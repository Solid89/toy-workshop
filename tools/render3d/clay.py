"""A small modelling language for the clay toys, on top of kit.py. Front is -Y, up is Z, a toy is about two units tall.
Colours are one-letter names from PAL or hex. Every shape joins the current group `g`; mg() presses several into one soft lump."""
import sys, os, math, random; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import kit
from math import pi, cos, sin, sqrt
PAL = dict(R='#d8383c', B='#2467cf', G='#2fa45a', Y='#f6b21f', V='#8d3aa0', O='#f2791f', K='#f6e7c8', P='#f48fa5', N='#7a4526', S='#6ab8ea', I='#8fd9b6', D='#2d3a46', W='#f7f1e6', A='#8f9aa5', T='#d9a066',
    H='#ee5f93', Z='#2a2523', L='#9ccc3c', Q='#1f9a96', M='#8e2433', U='#24407a', E='#e8cfa6', F='#1f6b3c', J='#e2a62e', C='#ff7a5c', X='#c9d1d8', _='#b79ae0')
mats = {}; g = None
def fresh():
    global g; mats.clear(); g = None
def c(k):
    if not isinstance(k, str): return k
    if k not in mats:
        h = PAL.get(k, k); mats[k] = clay(h) if k[0] not in '*!~' else metal(PAL.get(k[1:], k[1:]), .28) if k[0] == '*' else glow(PAL.get(k[1:], k[1:]), .55) if k[0] == '!' else plain(PAL.get(k[1:], k[1:]), .12, .8)   # *metal !glowing ~shiny
        if k[0] not in '*!~': mats[k].node_tree.nodes['Principled BSDF'].inputs['Subsurface Weight'].default_value = 0   # half the rendering time, no visible difference at this size
    return mats[k]
v3 = lambda r: tuple(r) if hasattr(r, '__len__') else (r, r, r)
Z0 = (0, 0, 0)
def s(x, y, z, r, k, rot=Z0, sub=4): return ball(v3(r), c(k), g, (x, y, z), rot, sub)
def cy(x, y, z, r, h, k, rot=Z0, r2=None, b=.05): return cyl(r, h, c(k), g, (x, y, z), rot, r2, bevel=b)
def bx(x, y, z, a, b, h, k, rot=Z0, r=.08, taper=None): return box((a, b, h), c(k), g, (x, y, z), rot, r=min(r, a/2.1, b/2.1, h/2.1), taper=taper)
def tb(k, r, pts, radii=None, closed=False, smooth=True, caps=True): return tube(pts, r, c(k), g, radii, closed, smooth, caps)
def cp(a, b, r, k, r2=None): return capsule(a, b, r, c(k), g, r2)
def lt(k, pts, x=0, y=0, z=0, rot=Z0, sub=2, warp=None, n=72): return lathe(pts, c(k), g, (x, y, z), rot, n=n, warp=warp, sub=sub)
def pr(k, line, d, x=0, y=0, z=0, rot=Z0, b=.04, holes=()): return prism(line, d, c(k), g, (x, y, z), rot, bevel=b, holes=holes)
def rg(x, y, z, R, r, k, rot=Z0, scale=None): return ring(R, r, c(k), g, (x, y, z), rot, scale)
def grp(loc, rot, make, scale=1):
    """make() in its own frame."""
    global g; keep = g; e = empty(keep, loc, rot); e.scale = v3(scale); g = e
    try: make()
    finally: g = keep
    return e
def mg(k, make, vox=.035, smooth=6, lump=0):
    global g; keep = g; g = None
    try: o = [q for q in flat(make())]
    finally: g = keep
    m = merge(o, c(k), vox, smooth, keep); return lumpy(m, lump, .3) if lump else m
def flat(v): return [q for w in v for q in flat(w)] if isinstance(v, (list, tuple)) else [v]
def two(f): return [f(-1), f(1)]
def ring_of(n, f, a0=0): return [f(a0+i*2*pi/n, i) for i in range(n)]
def ov(a, b, n=40, x=0, y=0): return [(x+cos(2*pi*i/n)*a, y+sin(2*pi*i/n)*b) for i in range(n)]
def poly(n, r, a0=90, r2=None): m = n*2 if r2 else n; return [(cos(pi*a0/180+i*2*pi/m)*(r2 if r2 and i%2 else r), sin(pi*a0/180+i*2*pi/m)*(r2 if r2 and i%2 else r)) for i in range(m)]
def rr(w, h, q=.1, n=6):
    q = min(q, w/2-.001, h/2-.001); return [(sx*(w/2-q)+cos(a+pi/2*i/n)*q, sy*(h/2-q)+sin(a+pi/2*i/n)*q) for sx, sy, a in ((1,1,0),(-1,1,pi/2),(-1,-1,pi),(1,-1,3*pi/2)) for i in range(n+1)]
def star(k, R, d, x=0, y=0, z=0, rot=Z0, n=5, q=.48, b=.05): return pr(k, poly(n, R, 90, R*q), d, x, y, z, rot, b)
def heart_line(w, n=44):
    """A heart w wide with evenly spaced points and a softly rounded tip (points bunched at the tip fold over when bevelled)."""
    q = [(w*.0303*16*sin(t)**3, w*.0303*(13*cos(t)-5*cos(2*t)-2*cos(3*t)-cos(4*t))) for t in [2*pi*i/720 for i in range(721)]]; d = [0]
    for a, b in zip(q, q[1:]): d.append(d[-1]+math.hypot(b[0]-a[0], b[1]-a[1]))
    out = []; k = 0
    for i in range(n):
        want = d[-1]*(i+.5)/n
        while d[k+1] < want: k += 1
        out.append(q[k])
    return out
def hrt(k, w, d, x=0, y=0, z=0, rot=Z0, b=.07): return pr(k, heart_line(w), d, x, y, z, rot, min(b, w*.075, d*.42))
# ----- faces -----
def ey(x, y, z, r=.085, k='Z'): s(x, y, z, (r, r*.7, r*1.15), '~'+k); s(x-r*.3, y-r*.62, z+r*.5, r*.34, '~W', sub=3)
def sm(x, y, z, w=.12, d=.07, r=.022, k='Z'): tb('~'+k, r, [(x-w,y+.05*w,z),(x-w*.5,y,z-d*.75),(x,y,z-d),(x+w*.5,y,z-d*.75),(x+w,y+.05*w,z)])
def fc(x, y, z, q=1, gap=.2, ch='P', e=.085, mouth=1, my=0):
    """Eyes, cheeks and a smile. (x,y,z): between the eyes; q: size."""
    for a in (-1, 1): ey(x+a*gap*q, y+.02*q, z, e*q); ch and s(x+a*(gap+.13)*q, y+.07*q, z-.17*q, (.08*q, .03*q, .055*q), ch)
    mouth and sm(x, y+my-.01*q, z-.14*q, .09*q, .06*q, .02*q)
def bow(k, x, y, z, q=1, kn=None, rot=Z0): grp((x, y, z), rot, lambda: ([s(a*.19*q, 0, 0, (.19*q,.08*q,.13*q), k, (0, a*18, 0)) for a in (-1,1)], s(0, -.05*q, 0, .08*q, kn or k)))
def cone(x, y, z, r, h, k, rot=Z0, tip=.02): return lt(k, [(0,0),(r*.9,0),(r,.03),(r*.5+tip*.5,h*.5),(tip,h*.96),(0,h)], x, y, z, rot, 1)
# ----- animals -----
def ear(kind, k, ik, q, x=.34, y=0, z=1.80, n=1):
    if kind == 'point': pr(k, [(-.19*n,-.06),(.19*n,-.06),(.03*q,.36*n)], .16, q*x, y, z, (0, q*17, 0), .06); pr(ik, [(-.10*n,0),(.10*n,0),(.02*q,.23*n)], .10, q*x, y-.07, z, (0, q*17, 0), .035)
    elif kind == 'round': s(q*(x+.05), y+.04, z, (.21*n,.10,.21*n), k); s(q*(x+.05), y-.045, z, (.13*n,.05,.13*n), ik)
    elif kind == 'flop': s(q*(x+.21), y-.02, z-.36, (.11*n,.20*n,.34*n), k, (0, q*-10, 0))
    elif kind == 'fold': s(q*(x+.08), y-.10, z-.08, (.19*n,.09,.17*n), k, (-28, q*30, 0))
    elif kind == 'long': tb(k, .14*n, [(q*.20,y+.04,z-.05),(q*.27,y+.06,z+.34*n),(q*.34,y+.04,z+.66*n)], [.9,1.15,.7]); tb(ik, .07*n, [(q*.205,y-.10,z+.12),(q*.265,y-.08,z+.35*n),(q*.325,y-.09,z+.56*n)], [.7,1.1,.6])
    elif kind == 'side': s(q*(x+.24), y+.02, z-.16, (.26*n,.09,.13*n), k, (0, q*14, 0)); s(q*(x+.26), y-.045, z-.16, (.17*n,.05,.07*n), ik, (0, q*14, 0))
def nose(kind, k, sk, y=-.52, z=1.28):
    if kind == 'dog': s(0, y, z, (.24,.19,.17), sk); s(0, y-.18, z+.07, (.085,.06,.062), k); sm(-.055, y-.165, z-.05, .055, .045, .018); sm(.055, y-.165, z-.05, .055, .045, .018)
    elif kind == 'cat': two(lambda q: (s(q*.085, y+.02, z-.02, (.115,.10,.09), sk), [tb('W', .011, [(q*.20,y-.02,z+a*.02),(q*.50,y+.03,z+a*.075)]) for a in (-1,0,1)])); s(0, y-.08, z+.055, (.055,.04,.042), k); sm(-.05, y-.075, z-.035, .05, .035, .015); sm(.05, y-.075, z-.035, .05, .035, .015)
    elif kind == 'bear': s(0, y+.02, z, (.22,.17,.16), sk); s(0, y-.14, z+.06, (.075,.055,.055), k); sm(0, y-.14, z-.04, .07, .05, .018)
    elif kind == 'pig': cy(0, y-.06, z+.02, .17, .16, sk, (90,0,0), b=.05); two(lambda q: s(q*.06, y-.145, z+.02, (.032,.02,.05), k, sub=3)); sm(0, y, z-.18, .10, .05, .018)
    elif kind == 'tip': s(0, y+.02, z+.02, (.15,.30,.13), sk); s(0, y-.27, z+.05, (.075,.06,.06), k); sm(0, y-.12, z-.09, .08, .04, .016)
    elif kind == 'long': s(0, y-.04, z-.04, (.23,.27,.20), sk); two(lambda q: s(q*.09, y-.28, z+.03, (.035,.03,.04), k, sub=3)); sm(0, y-.27, z-.09, .12, .05, .018)
def pet(k, belly=None, ek='point', ear_k=None, ik='P', no='cat', nk='P', sk='W', tail='curl', tk=None, paws=None, marks=None, extra=None, en=1, head=1, turn=-24, gap=.2, e=.085, ez=1.50, ch='P', lying=0, body=1, tip=None):
    """A sitting animal. marks() and extra() add what is special about it, in the animal's own frame."""
    def make():
        mg(k, lambda: [s(0,.10,.60,(.50*body,.50*body,.58),k), s(0,-.04,1.42,(.56*head,.50*head,.50*head),k), s(0,.02,1.0,(.34,.32,.30),k)])
        for q in (-1, 1): s(q*.40*body,.18,.32,(.25,.40,.30),k); s(q*.42*body,-.24,.11,(.17,.26,.12),paws or k); cp((q*.20,-.26,.82),(q*.20,-.42,.16),.13,k); s(q*.20,-.50,.10,(.155,.20,.11),paws or k); ear(ek, ear_k or k, ik, q, n=en, z=1.80+(head-1)*.4) if ek else None
        belly and s(0,-.27,.74,(.27,.18,.34),belly); fc(0,-.53*head,ez,1,gap,ch,e,0); nose(no, nk, sk, -.52*head)
        if tail == 'curl': tb(tk or k, .11, [(0,.50,.22),(.42,.72,.24),(.74,.50,.52),(.66,.30,.86)], [1,1,.95,.7]); tip and s(.66,.30,.88,.10,tip)
        elif tail == 'up': tb(tk or k, .10, [(0,.55,.35),(.30,.80,.60),(.44,.72,1.02)], [1,.95,.7]); tip and s(.44,.72,1.04,.10,tip)
        elif tail == 'bush': mg(tk or k, lambda: [s(.32,.60,.34,.20,k), s(.58,.56,.60,.27,k), s(.70,.46,.94,.24,k)]); tip and s(.74,.42,1.16,.17,tip)
        elif tail == 'puff': s(.10,.66,.46,.20,tk or k)
        elif tail == 'stub': s(.12,.62,.50,(.10,.16,.10),tk or k)
        marks and marks(); extra and extra()
    grp(Z0, (0,0,turn), make)
def beast(k, legs='', hk=None, ek='round', ear_k=None, ik='P', no='long', nk='Z', sk=None, tail='cow', tk=None, hoof='D', marks=None, extra=None, L=.74, H=.60, hy=-.80, hz=1.42, hr=(.42,.42,.42), turn=-34, neck=.28, en=.8, gap=.17, ch='P', e=.08, leg=.19, eyes=1, bz=None):
    """A standing four-legged animal. H: leg length; hy, hz: where the head is."""
    z = bz or H+.42
    def make():
        lk = legs or k; mg(k, lambda: [s(0,.16,z,(.52,L,.48),k), tb(k, neck, [(0,-.40,z+.10),(0,(hy-.40)/2,(hz+z)/2),(0,hy+.06,hz)], [1.15,1,1])]); s(0,hy,hz,hr,hk or k,sub=5)
        for q in (-1, 1):
            for y in (-.32, .62): cp((q*.30,y,H+.12),(q*.32,y,.16),leg,lk); cy(q*.32,y,.09,leg*1.04,.18,hoof,b=.05)
            ek and ear(ek, ear_k or hk or k, ik, q, .22+hr[0]*.25, hy+.05, hz+hr[2]*.86, en)
        if eyes: [ey(q*gap, hy-hr[1]*.90, hz+.10, e) for q in (-1,1)]; ch and [s(q*(gap+.12), hy-hr[1]*.76, hz-.08, (.075,.03,.05), ch) for q in (-1,1)]
        no and nose(no, nk, sk or 'K', hy-hr[1]*.92, hz-.16)
        if tail == 'cow': tb(tk or k, .045, [(0,.88,z+.15),(.05,1.06,z-.05),(.06,1.08,z-.40)]); s(.06,1.09,z-.46,(.09,.09,.13),tk or 'N')
        elif tail == 'horse': tb(tk or 'N', .13, [(0,.86,z+.20),(.04,1.10,z+.02),(.08,1.16,z-.45)], [.7,1.2,.4])
        elif tail == 'stub': s(0,.92,z+.10,.13,tk or k)
        marks and marks(); extra and extra()
    grp(Z0, (0,0,turn), make)
def bird(k, belly='W', beak='O', bk='short', wing=None, tail=None, legs='O', head=.44, turn=-32, marks=None, extra=None, body=(.52,.66,.52), feet=1, e=.08, ch='P'):
    """A perched bird: round body, big head, folded wings."""
    def make():
        mg(k, lambda: [s(0,.06,.78,body,k), s(0,-.24,1.44,head,k), s(0,-.10,1.12,(.36,.38,.30),k)])
        belly and s(0,-.26,.76,(.40,.38,.40),belly); y = -.24-head
        for q in (-1, 1): s(q*body[0],.14,.80,(.12,.44,.27),wing or k,(12,0,q*6)); ey(q*.17,y+.08,1.52,e); ch and s(q*.29,y+.14,1.36,(.075,.03,.055),ch); feet and (cp((q*.18,-.02,.30),(q*.18,-.06,.10),.05,legs), [s(q*.18+a*.09,-.20,.05,(.055,.15,.05),legs,(0,0,a*-24)) for a in (-1,0,1)])
        if bk == 'short': cone(0,y+.06,1.40,.12,.26,beak,(90,0,0))
        elif bk == 'bill': s(0,y-.06,1.36,(.22,.26,.07),beak); s(0,y-.02,1.29,(.17,.20,.05),beak)
        elif bk == 'hook': tb(beak,.12,[(0,y+.08,1.46),(0,y-.12,1.44),(0,y-.20,1.28)],[1.1,1,.4])
        elif bk == 'long': tb(beak,.13,[(0,y+.08,1.44),(0,y-.24,1.48),(0,y-.56,1.36)],[1.1,1.2,.6])
        tail and [s(a*.12,.78,.76,(.10,.34,.055),tail,(24,0,a*-14)) for a in (-1,0,1)]
        marks and marks(); extra and extra()
    grp(Z0, (0,0,turn), make)
def fish(k, fin='O', belly=None, turn=-62, L=.80, H=.52, marks=None, extra=None, tail=1, e=.11, z=.85, face=1, dorsal=1, flukes=None):
    """Swims to the left, a little toward us."""
    def make():
        mg(k, lambda: [s(0,0,z,(H*.72,L,H),k), s(0,L*.75,z,(H*.28,L*.45,H*.42),k)]); belly and s(0,-.06,z-.10,(H*.66,L*.90,H*.86),belly)
        if tail: mg(fin, lambda: [s(0,L*1.10,z,(.07,.20,.12),fin), *[s(0,L*1.10+.26,z+a*.22,(.07,.30,.15),fin,(a*42,0,0)) for a in (-1,1)]], .03, 2)
        if flukes: mg(flukes, lambda: [cp((0,L*.95,z),(0,L*1.32,z+.16),H*.17,flukes), *[s(q*.24,L*1.42,z+.22,(.28,.17,.065),flukes,(12,q*-16,q*26)) for q in (-1,1)]], .03, 3)
        dorsal and pr(fin, [(-.36,0),(.30,0),(.34,.10),(.06,.36),(-.18,.30)], .12, 0, .05, z+H*.86, (0,0,90), .05); [s(q*H*.74,-.05,z-.12,(.06,.24,.13),fin,(30,0,q*24)) for q in (-1,1)]
        face and [ey(q*H*.52,-L*.68,z+.10,e) for q in (-1,1)]; face and ([s(q*H*.55,-L*.62,z-.12,(.03,.07,.05),'P') for q in (-1,1)], sm(0,-L*.985,z-.10,.09,.05,.022)); marks and marks(); extra and extra()
    grp(Z0, (0,0,turn), make)
def collar(k, tag='~Y', z=1.02): rg(0,-.03,z,.36,.06,k,(8,0,0)); tag and s(0,-.42,z-.08,.08,tag)
def spots(k, pts, r=.10): [s(*p[:3], (r*(p[3] if len(p) > 3 else 1),)*3 if len(p) < 5 else p[3:6], k, sub=3) for p in pts]
def scarf(k, z=1.02, k2=None): rg(0,-.03,z,.36,.10,k,(6,0,0)); cp((.22,-.38,z-.04),(.28,-.50,z-.42),.09,k2 or k)
# ----- wheels -----
def wh(x, y, r, k='D', hub='K', w=.20): cy(x, y, r, r, w, k, (0,90,0), b=.06); cy(x, y, r, r*.52, w+.05, hub, (0,90,0), b=.04)
def wheels(x, ys, r=.27, k='D', hub='K', w=.20): [wh(q*x, y, r, k, hub, w) for q in (-1,1) for y in ys]
def lamps(x, y, z, r=.10, k='Y'): two(lambda q: s(q*x, y, z, (r,r*.6,r), k))
def car(k, cabin=None, glass='S', hub='K', L=2.0, W=1.04, h=.46, top=(.84,1.0,.52), ty=.14, tz=.96, wr=.28, turn=-38, extra=None, bump='K', face=1, lift=0):
    def make():
        z = .30+h/2+lift; mg(k, lambda: [bx(0,0,z,W,L,h,k,r=.18)]+([bx(0,ty,tz+lift,top[0],top[1],top[2],k,r=.18)] if top and not cabin else []), .04, 5)
        if top: cabin and bx(0,ty,tz+lift,top[0],top[1],top[2],cabin,r=.14); y0, y1 = ty-top[1]/2, ty+top[1]/2; bx(0,y0-.01,tz+lift+.03,top[0]*.80,.08,top[2]*.58,glass,(-10,0,0),.05); bx(0,y1+.01,tz+lift+.03,top[0]*.80,.08,top[2]*.55,glass,(8,0,0),.05); two(lambda q: bx(q*(top[0]/2+.005),ty,tz+lift+.03,.06,top[1]*.72,top[2]*.54,glass,r=.04))
        wheels(W/2-.03, (-L*.30, L*.31), wr, 'D', hub); lamps(W*.32,-L/2-.005,z+.05); bump and (cp((-W*.42,-L/2-.03,z-.16),(W*.42,-L/2-.03,z-.16),.065,bump), cp((-W*.42,L/2+.03,z-.16),(W*.42,L/2+.03,z-.16),.065,bump)); extra and extra()
    grp(Z0, (0,0,turn), make)
# ----- people -----
def doll(skin='#f0c39a', hair='N', top='R', legs='B', shoes='D', style='short', hat=None, item=None, dress=0, turn=-16, sleeve=None, extra=None, arms=((-.50,-.20,.74),(.50,-.20,.74)), beard=0):
    """A little clay person with a big head."""
    def make():
        if dress: lt(top, [(0,.20),(.50,.20),(.53,.26),(.36,.70),(.24,1.02),(0,1.06)], sub=2)
        else: mg(legs, lambda: [cp((q*.15,0,.48),(q*.16,0,.16),.135,legs) for q in (-1,1)]+[s(0,0,.52,(.29,.22,.16),legs)]); lt(top, [(0,.46),(.29,.46),(.32,.54),(.30,.80),(.22,1.02),(0,1.06)], sub=2)
        for q, a in zip((-1,1), arms): s(q*.17,-.09,.09,(.145,.22,.10),shoes); cp((q*.24,0,.94),a,.095,sleeve or top); s(*a,.105,skin)
        s(0,-.02,1.42,(.47,.44,.44),skin,sub=5); fc(0,-.45,1.42,1,.17,'P',.07); s(0,-.47,1.34,(.045,.04,.04),skin)
        if style != 'bald':
            if style == 'long': mg(hair, lambda: [s(0,.14,1.44,(.53,.42,.48),hair), s(0,.20,1.02,(.46,.26,.44),hair)])
            elif style == 'bun': s(0,.10,1.50,(.51,.45,.45),hair); s(0,.16,2.02,.21,hair)
            elif style == 'pigtails': s(0,.10,1.50,(.51,.45,.45),hair); two(lambda q: (s(q*.60,.06,1.30,(.17,.17,.28),hair), s(q*.50,.04,1.52,.07,'R')))
            elif style == 'curly': [s(cos(a)*.40,.08+sin(a)*.32,1.62+.12*cos(i*2.1),.21,hair) for i, a in enumerate([k*2*pi/9 for k in range(9)])]; s(0,.12,1.66,(.44,.40,.36),hair); two(lambda q: s(q*.47,.12,1.36,.17,hair))
            else: s(0,.10,1.50,(.505,.45,.44),hair)
            mg(hair, lambda: [s(a*.24,-.28+abs(a)*.12,1.74-abs(a)*.05,(.17,.15,.13),hair,(0,a*30,0)) for a in (-1.4,-.7,0,.7,1.4)])
        beard and mg(beard, lambda: [s(0,-.30,1.16,(.34,.20,.24),beard), s(0,-.32,.94,(.22,.15,.20),beard)]); hat and hat(); item and item(); extra and extra()
    grp(Z0, (0,0,turn), make)
# ----- food and other round things -----
def leaf(k, x, y, z, rot=Z0, q=1): return s(x, y, z, (.20*q,.05*q,.10*q), k, rot)
def stem(k, x, y, z, h=.24, r=.04, lean=.08): return tb(k, r, [(x,y,z),(x+lean*.3,y,z+h*.5),(x+lean,y,z+h)], [1.1,.9,1])
def smile_on(x, y, z, q=1): fc(x, y, z, q)
def plate(r=.95, k='W', z=.05, rim='S'): lt(k, [(0,0),(r*.6,0),(r,.09),(r*.98,.14),(r*.62,.06),(0,.05)], 0, 0, z-.05, sub=2); rim and rg(0,0,z+.065,r*.97,.028,rim)
def sprinkles(pts, ks='YBGVWR', r=.028, l=.055, seed=1):
    rnd = random.Random(seed)
    for i, p in enumerate(pts): grp(p, (rnd.uniform(-60,60), rnd.uniform(-60,60), rnd.uniform(0,180)), lambda: cp((-l,0,0),(l,0,0),r,ks[i%len(ks)]))
def dome_pts(R, z, n, zr=1, seed=.5, low=.15):
    out = []
    for i in range(n): u = low+(1-low)*((i+seed)/n); a = i*2.39996; q = sqrt(max(0,1-u*u)); out.append((cos(a)*q*R, sin(a)*q*R, z+u*R*zr))
    return out
def base(k='N', r=.7, h=.12): return cy(0,0,h/2,r,h,k,b=.05)
# ----- the camera -----
def bounds():
    import numpy as np; kit.C.view_layer.update(); dg = kit.C.evaluated_depsgraph_get(); out = []
    for o in kit.C.scene.objects:
        if o.type not in ('MESH','CURVE') or o.hide_render: continue
        e = o.evaluated_get(dg); me = e.to_mesh(); n = len(me.vertices)
        if n: a = np.empty(n*3); me.vertices.foreach_get('co', a); m = np.array(e.matrix_world); out.append(a.reshape(-1,3) @ m[:3,:3].T + m[:3,3])
        e.to_mesh_clear()
    return np.concatenate(out)
def shoot(path, build, size=312, elev=16, samples=16, force=False):
    if os.path.exists(path) and not force: return
    reset(samples); fresh(); lights(1.05, 1); build(); pts = bounds(); e = rad(elev); xs = pts[:,0]; ys = pts[:,2]*cos(e)+pts[:,1]*sin(e)
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max(); w, h = (x1-x0)*1.03, (y1-y0)*1.03; m = (y0+y1)/2; q = size/max(w, h); camera(((x0+x1)/2, m*sin(e), m*cos(e)), elev, w, max(8, round(w*q)), aspect=h/w, dist=40); render(path)
SHELVES = []
def shelf(id, name, **kw): SHELVES.append(dict(id=id, name=name, toys=[], **kw))
def toy(id, name, build, elev=14): SHELVES[-1]['toys'].append((id, name, build, elev))
