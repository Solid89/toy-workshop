"""One clay scene for each of the 20 worlds: its title card, the big picture between worlds on the map, and a backdrop for her portrait.
Also the bookcase: a crown, a stretch that repeats and a foot.   python scenes.py out-dir [--only w01,w02,case] [--part k/n] [--force ids|all] [--quick]
python scenes.py pack out-dir : writes app/scenes/wNN.webp and the bookcase pieces into app/art"""
import sys, os, time, importlib; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit, bpy
from clay import *
import clay as CL
for m in sorted(f[:-3] for f in os.listdir(os.path.dirname(os.path.abspath(__file__))) if f.startswith('shelf_') and f.endswith('.py')): importlib.import_module(m)
TOYS = {t[0]:t[2] for q in CL.SHELVES for t in q['toys']}
def put(id, x, y=0, turn=0, k=1, z=0, tilt=0):
    """A toy standing on the floor at (x, y); y grows away from the viewer."""
    was = set(bpy.data.objects); e = grp((x, y, 0), (tilt, 0, turn), TOYS[id], k)
    for o in set(bpy.data.objects)-was-{e}:
        if o.parent is None: o.parent = e                            # the twelve oldest toys stand on their own
    lift(was, e, z)
def lift(was, e, z):
    import numpy as np; kit.C.view_layer.update(); dg = kit.C.evaluated_depsgraph_get(); low = 1e9
    for o in set(bpy.data.objects)-was:
        if o.type not in ('MESH','CURVE'): continue
        v = o.evaluated_get(dg); me = v.to_mesh(); n = len(me.vertices)
        if n: a = np.empty(n*3); me.vertices.foreach_get('co', a); m = np.array(v.matrix_world); low = min(low, (a.reshape(-1,3) @ m[:3,:3].T + m[:3,3])[:,2].min())
        v.to_mesh_clear()
    e.location.z += z-low
def flat_(k, line, x, y, z, d=.2, b=.05, rot=(0,0,0)): return pr(k, line, d, x, y, z, rot, b)
def room(floor, wall, deep=5.5):                                     # a floor that curves up into a wall
    pts = [(-9, .0), (deep-1.2, 0), (deep-.5, .12), (deep-.1, .55), (deep, 1.3), (deep, 12)]; import bmesh
    me = bpy.data.meshes.new('room'); bm = bmesh.new(); rows = [[bm.verts.new((x, y, z)) for y, z in pts] for x in (-16, 16)]
    for i in range(len(pts)-1): f = bm.faces.new((rows[0][i], rows[1][i], rows[1][i+1], rows[0][i+1])); f.material_index = 0 if i < 1 else 1
    bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('room', me); kit.C.collection.objects.link(o); me.materials.append(c(floor)); me.materials.append(c(wall))
def discs(k, spots, y=5.2, d=.12):
    for x, z, r in spots: cy(x, y, z, r, d, k, (90,0,0), b=.04)
def hills(ks, y=4.6):
    for i, (x, r, h) in enumerate(((-5.2,3.4,2.2),(-1.2,3.0,1.6),(3.4,3.8,2.5),(7,3,1.9))): s(x, y+.3*(i%2), -.3, (r, .8, h+.3), ks[i%len(ks)])
def cloud(x, z, q=1, y=4.4, k='W'): mg(k, lambda: [s(x+a*q, y, z+b*q, r*q, k) for a, b, r in ((-.7,0,.42),(-.25,.24,.52),(.3,.16,.5),(.75,0,.38),(0,-.06,.5))], .06, 4)
def gift(x, y, w, h, k, r='Y', turn=0):
    def make(): bx(0,0,h/2,w,w,h,k,r=.06); bx(0,0,h/2,w+.03,w*.20,h+.03,r,r=.03); bx(0,0,h/2,w*.20,w+.03,h+.03,r,r=.03); bow(r,0,0,h+.12*w+.06,.9*w)
    grp((x,y,0),(0,0,turn),make)
def pine(x, y, h, k='F'): cy(x, y, .3, .16*h, .7, 'N'); [cone(x, y, .45+i*.42*h, (.95-.24*i)*h, .95*h, k) for i in range(3)]
def trunk(x, y, r, k='#5a3a24'): lt(k, [(0,0),(r*1.7,0),(r*1.15,.4),(r,1.2),(r*.95,3),(r*1.1,6),(0,6)], x, y, 0, sub=1)
def onion(x, y, r, h, k, top): cy(x, y, h/2, r, h, k); lt(top, [(0,0),(r*.98,0),(r*1.32,.45*r),(r*1.2,1.0*r),(r*.5,1.7*r),(r*.12,2.3*r),(0,2.5*r)], x, y, h, sub=2); s(x, y, h+2.55*r, .10, '*J')
def curtain(k, n=16, top=9):
    for i in range(n): x = -8+i*16/(n-1); cp((x, 5.0+.12*(i%2), -.2), (x, 5.0+.12*(i%2), top), .62, k)
def floorboards(ks, n=9):
    for i in range(n): bx(0, -3.4+i*1.0, .0, 30, .97, .10, ks[i%len(ks)], r=.03)
def tiles_(a, b, n=8, m=16, q=1.1):
    for i in range(n):
        for j in range(m): bx((j-m/2+.5)*q, -3.6+i*q, .0, q*.985, q*.985, .10, a if (i+j)%2 else b, r=.03)
def water(k='#2f8fc0', k2='#7cc7e8'):
    for i in range(7): tb(k2 if i%2 else k, .34, [(x, -2.8+i*1.15+.18*sin(x*1.6+i*2), .02) for x in [-9+j*.6 for j in range(31)]])
G = {}
def scene(n):
    def deco(f): G['w%02d' % n] = f; return f
    return deco
@scene(1)
def _(): room('#c08a52','#1f7a76'); floorboards(('#b98148','#a9713c')); discs('#2a8f89',[(-4.6,3.9,1.15),(4.9,4.3,1.4)]); kit.gear(1.5,12,.3,c('*J'),None,(-5.0,4.9,3.7),tooth=.3,hole=.3,spokes=5); kit.gear(1.0,10,.3,c('T'),None,(4.6,4.9,4.6),tooth=.24,hole=.22,spokes=4); put('jackinbox',-3.1,.9,18,1.25); put('blocks',-1.2,1.6,-8,1.35); put('teddybrown',1.1,1.0,6,1.45); put('botred',3.4,1.2,-16,1.35); put('spinningtop',-2.0,-1.0,0,.75); put('train',.2,-1.1,-28,.95); put('hammertool',2.4,-1.0,24,.75); put('duck',4.4,-.7,-26,.75); put('rockinghorse',-4.9,-.3,30,.95)
@scene(2)
def _(): room('#6d4a2c','#3a2a44'); [kit.gear(r,t,.35,c(k),None,(x,4.7+.2*i,z),(0,0,0),tooth=.28,hole=.3,spokes=q) for i,(r,t,k,x,z,q) in enumerate(((2.2,18,'*J',-4.2,3.4,6),(1.4,12,'*C',-.9,4.6,5),(2.6,22,'#8a6a3a',3.8,3.2,7),(.9,9,'*A',1.0,2.6,4)))]; put('grandclock',-2.4,1.5,12,1.6); put('botgold',.2,1.0,0,1.5); put('gearset',2.7,1.2,-10,1.25); put('telescope',4.7,.8,-24,1.15); put('kaleidoscope',-.9,-1.1,30,.8); put('compass',1.5,-1.2,-12,.7); put('owl',-4.4,.3,22,1.0); put('wrench',3.4,-1.1,30,.7)
@scene(3)
def _(): room('#fbe2c8','#f79bb8'); hills(('#ffd0dd','#fff1d8','#c9efe0','#ffc2d2')); put('gingerhouse',0,1.6,-8,1.9); [put('candycane',x,1.9,t,1.6) for x,t in ((-2.5,0),(2.6,180))]; put('gumballs',-4.2,1.0,10,1.3); put('cupcakestand',4.3,1.1,-8,1.3); put('donut',-2.2,-.9,16,.85); put('teddychef',2.3,-.5,-12,1.05); put('wrappedcandy',-.8,-1.4,24,.7); put('icecream',-3.8,-.8,0,.85); put('lollipop',.7,-1.3,-8,.8); put('macaron',3.9,-.9,-24,.7)
@scene(4)
def _(): room('#e8c79a','#b3303a'); [tb('*J',.05,[(x,5.0,z) for z in (0,9)]) for x in range(-8,9,1)]; gift(-3.6,1.6,1.7,1.7,'B','Y',12); gift(-1.4,2.2,1.9,2.4,'G','R',-10); gift(1.2,1.9,2.0,1.6,'P','V',8); grp((1.2,1.9,1.62),Z0,lambda: gift(0,0,1.2,1.0,'Y','B',30)); gift(3.7,1.7,1.7,2.1,'V','I',-14); put('teddylove',0,-.5,4,1.1); put('scissors',-2.3,-.9,20,.8); put('spools',2.4,-.8,-10,.9); put('balloon',-4.8,.2,0,1.1); put('ringbox',1.2,-1.4,-20,.55); gift(-3.7,-.6,.9,.8,'O','K',30); gift(4.2,-.4,1.0,.9,'R','W',-24)
@scene(5)
def _(): room('#7d8792','#79c3ea'); cloud(-4.8,5.0,1.1); cloud(3.8,5.6,.9); put('bakery',-4.4,3.0,14,1.7); put('flowershop',-1.6,3.4,4,1.7); put('schoolhouse',1.6,3.4,-4,1.7); put('cottage',4.5,3.0,-14,1.7); [tb('RYBG'[i%4],.02,[(-7+i,4.0,3.9),(-6+i,4.0,3.9)]) for i in range(0)]; tb('W',.03,[(-6,2.2,4.3),(-3,2.2,3.7),(0,2.2,3.5),(3,2.2,3.7),(6,2.2,4.3)]); [pr('RYBGVO'[i%6],[(-.2,0),(.2,0),(0,-.45)],.04,-5.4+i*.9,2.15,3.5+.02*(i-6)**2,Z0,.01) for i in range(13)]; put('elephant',0,.3,-18,1.35); put('drum',-2.2,-.3,14,1.05); put('tinsoldier',-3.7,-.4,10,1.1); put('botblue',2.2,-.2,-12,1.1); put('trumpet',3.8,-.7,-14,.85); put('schoolbus',-.4,-2.2,-30,.8)
@scene(6)
def _(): room('#d8b58c','#f2ead6'); [mg(k,lambda x=x,z=z,q=q: [s(x+cos(a)*q*.7,4.9,z+sin(a)*q*.62,(q*.42,.10,q*.42),k) for a in [i*2*pi/6+q for i in range(6)]]+[s(x,4.9,z,(q*.8,.12,q*.75),k)],.06,3) for k,x,z,q in (('R',-4.8,4.2,1.3),('B',-1.6,5.0,1.1),('Y',1.6,4.0,1.35),('G',4.8,4.7,1.2),('V',3.2,2.2,.8),('O',-3.2,2.1,.8))]; put('painter',0,.8,0,1.55); put('paintbox',-2.3,.6,16,1.15); put('crayons',2.3,.7,-12,1.2); put('paintcan',3.9,.6,-6,1.0); put('pencil',-4.1,.8,10,1.35); put('rainbow',-.1,2.8,0,1.7); put('chalkboard',-3.4,2.4,16,1.2); [cy(x,-1.2,.32,.34,.55,k) for x,k in ((-1.6,'R'),(-.7,'Y'),(1.0,'B'),(1.9,'G'))]
@scene(7)
def _(): room('#e7b96a','#d6455e'); [cp((x,5.0,-.2),(x,5.0,9),.52,'W' if i%2 else '#d6455e') for i,x in enumerate([-8+j for j in range(17)])]; put('carousel',0,1.6,0,1.9); put('ferriswheel',-3.8,2.2,10,1.9); put('ticketbooth',3.3,1.6,-12,1.45); put('popcorncart',4.8,.2,-22,1.1); put('clown',-2.0,-.5,12,1.05); put('cottoncandy',2.0,-.8,0,.85); put('balloon',-4.8,-.3,0,1.0); put('strongman',.3,-1.3,0,.85)
@scene(8)
def _(): room('#a08c70','#6f9fb0'); cloud(-3.8,5.0,1.2,k='#e9eef0'); cloud(4.4,4.6,1.0,k='#e9eef0'); put('station',-3.6,2.4,10,1.8); put('watertower' if 'watertower' in TOYS else 'signal',4.6,2.0,-8,1.5); [bx(-9+i*.62,.1,.04,.26,1.7,.12,'N',r=.03) for i in range(30)]; [cp((-9,.1+q*.5,.18),(9,.1+q*.5,.18),.07,'*A') for q in (-1,1)]; put('steamer',-1.6,.1,-90 if False else 0,1.35,.2); put('coalcar',1.0,.1,0,1.0,.2); put('boxcar',3.0,.1,0,1.0,.2); put('caboose',5.0,.1,0,1.0,.2); put('signal',1.9,2.4,0,1.3); put('tram',-3.4,-1.9,-14,.9); put('schoolbell',.2,-1.9,0,.6)
@scene(9)
def _(): room('#2f86b5','#3b5f9a'); water(); cloud(-1.5,5.2,1.0,k='#cfdcf2'); put('lighthouse',-3.7,2.6,0,2.2); put('oceanliner',2.6,2.6,-16,1.7,.1); put('sailboat',-.7,1.6,14,1.35,.1); put('tugboat',1.8,-.1,-22,1.15,.1); put('whale',-2.6,-.7,24,1.0,.0); put('pelican',4.4,-.3,-20,.95); put('anchor',.1,-1.5,10,.7); put('moon',4.3,4.6,0,.9,4.6)
@scene(10)
def _(): room('#9a6236','#8f1d2e'); curtain('#a32436'); floorboards(('#a86c3a','#96602f')); [grp((q*5.4,3.6,0),Z0,lambda: [cp((i*.42*q,.0,0),(i*.42*q,.0,9),.34,'#c02f40') for i in range(4)]) for q in (-1,1)]; tb('*J',.07,[(-5.2,3.3,2.2),(-6.4,3.2,2.0)]); tb('*J',.07,[(5.2,3.3,2.2),(6.4,3.2,2.0)]); put('pianotoy',-2.7,1.3,18,1.3); put('teddyballet',0,.6,0,1.5); put('harp',2.6,1.4,-12,1.45); put('jester',-1.3,-.8,12,.95); put('princess',1.4,-.7,-12,.95); put('violin',3.6,-.7,-16,.85); put('king',-3.9,-.4,18,1.0); [cy(-4+i*1.6,-2.6,.12,.22,.24,'*J') for i in range(6)]
@scene(11)
def _(): room('#4a4a72','#1f2c5e'); cy(0,4.9,4.0,2.9,.3,'*J',(90,0,0)); cy(0,4.75,4.0,2.6,.3,'#f6ecd0',(90,0,0)); [bx(sin(a)*2.2,4.55,4.0+cos(a)*2.2,.12,.08,.42 if i%3 else .62,'#33260f',(0,a*180/pi,0),r=.03) for i,a in enumerate([j*pi/6 for j in range(12)])]; cp((0,4.5,4.0),(1.0,4.5,5.1),.09,'#33260f'); cp((0,4.5,4.0),(-1.7,4.5,4.6),.07,'#33260f'); s(0,4.45,4.0,.2,'*J'); put('bigben',-3.9,1.9,10,1.8); put('owl',-1.4,.5,14,1.2); put('grandclock',1.5,1.1,-6,1.4); put('monbat',3.6,1.0,-14,1.15); put('lantern',-2.7,-.8,0,.9); put('schoolbell',.2,-1.1,0,.75); put('moon',5.2,3.4,0,1.0,4.4); put('goldengoose' if False else 'mouse',2.6,-1.0,-24,.7); [star('!Y',.16,.06,x,5.0,z) for x,z in ((-5.6,5.6),(-4.4,6.4),(4.0,6.6),(5.9,2.6),(-6.4,3.8))]
@scene(12)
def _(): room('#3c5a34','#12352c'); [trunk(x,y,r) for x,y,r in ((-5.4,3.6,.6),(-2.6,4.4,.5),(2.8,4.3,.55),(5.6,3.4,.65),(.2,4.8,.4))]; [put('lantern',x,y,0,.8,z) for x,y,z in ((-3.9,2.6,3.4),(1.4,3.2,4.0),(4.2,2.4,3.2),(-1.2,3.2,3.3))]; [cp((x,y,z+1.4),(x,y,9),.02,'K') for x,y,z in ((-3.9,2.6,3.4),(1.4,3.2,4.0),(4.2,2.4,3.2),(-1.2,3.2,3.3))]; put('mushroomhouse',-2.6,1.4,10,1.5); put('fox',.2,.5,-10,1.25); put('deer',2.6,1.2,-14,1.5); put('hedgehog',-1.2,-1.0,20,.75); put('firefly',1.5,-.9,-14,.8); put('treehouse',4.9,1.2,-10,1.4); put('raccoon',-4.3,-.2,22,.95); [s(x,y,z,.07,'!Y') for x,y,z in ((-3,0,2.6),(-.4,1.8,3.2),(1.8,.2,2.6),(3.6,.6,3.3),(-5,1,2.4),(.8,-.6,1.9))]
@scene(13)
def _(): room('#86c160','#bfe5f4'); hills(('#a4d676','#8fcb62','#b6e08a')); rgs = 'ROYGBV'; [tb(k,.17,[(cos(a)*(4.7-i*.33),4.2,-.4+sin(a)*(4.7-i*.33)) for a in [pi*j/24 for j in range(25)]]) for i,k in enumerate(rgs)]; cloud(-4.9,.7,1.0,3.8); cloud(4.9,.7,1.0,3.8); put('sunflower',-3.0,1.4,8,1.5); put('tulips',-1.4,.9,0,1.15); put('bunny',.3,.5,-8,1.25); put('birdhouse',2.3,1.6,-8,1.5); put('wateringcan',3.9,.7,-20,1.1); put('butterfly',-.4,-1.2,16,.8); put('bee',1.7,-1.0,-12,.8); put('daisies',-3.7,-.5,0,.9); put('snail',3.4,-1.0,-26,.7); put('fountain',-4.9,1.2,0,1.1)
@scene(14)
def _(): room('#b98a58','#cfe0e8'); floorboards(('#b98a58','#a87a4a')); [pr('W',[(-1.5,-2.4),(1.7,-2.4),(1.2,2.2),(.0,2.6)],.12,x,4.6,4.0,(0,0,0),.05) for x in (-4.0,.2)]; pr('R',[(-1.3,-2.4),(1.9,-2.4),(.6,2.8)],.12,4.3,4.6,4.0,Z0,.05); [cp((x,4.8,0),(x,4.8,8),.12,'N') for x in (-5.4,-1.4,3.0)]; put('shipwheel',-2.7,1.3,10,1.5); put('jollyroger',-.6,1.9,0,1.6); put('shipbottle',1.4,.7,-8,1.2); put('sailorhat',3.4,.9,-8,1.1); put('spyglass',-1.3,-.9,20,.8); put('anchor',4.6,-.2,-10,1.05); put('barrel',-4.6,.4,0,1.15); put('teddysailor',.6,-1.0,-6,.95); put('compass',2.5,-1.1,-14,.7); [rg(-3.4,-1.2,.10+.13*i,.42-.03*i,.075,'T') for i in range(3)]
@scene(15)
def _(): room('#7d8496','#3b4158'); cy(0,4.9,3.4,3.1,.5,'*A',(90,0,0)); cy(0,4.6,3.4,2.6,.4,'#5d6478',(90,0,0)); [cp((0,4.3,3.4),(cos(a)*1.7,4.3,3.4+sin(a)*1.7),.12,'*J') for a in [j*pi/3+.3 for j in range(6)]]; rg(0,4.3,3.4,1.7,.11,'*J',(90,0,0)); s(0,4.2,3.4,.36,'*J'); [s(cos(a)*2.85,4.6,3.4+sin(a)*2.85,.16,'*J') for a in [j*pi/6 for j in range(12)]]; put('treasurechest',-2.6,1.0,16,1.45); put('dragon',0,.9,-6,1.5); put('crownhat',2.4,.9,-6,1.05); put('coinstack',4.0,.7,0,1.0); put('goldengoose',-4.7,.3,24,1.05); put('lovekey',-.9,-1.1,20,.8); put('safetypin' if False else 'crystalball',1.5,-.9,0,.8); put('coinstack',3.0,-.9,0,.6)
@scene(16)
def _(): room('#f0d8a4','#c5402f'); [onion(x,4.6,r,h,k,t) for x,r,h,k,t in ((-4.4,.8,2.4,'W','B'),(-1.9,.95,3.2,'E','G'),(1.2,1.1,3.8,'W','*J'),(4.1,.85,2.6,'E','V'))]; [put('nestingdoll',x,y,t,q) for x,y,t,q in ((-3.9,.9,14,1.9),(-1.9,.7,8,1.5),(-.35,.4,2,1.15),(.85,.15,-4,.85),(1.75,0,-8,.6))]; put('kettle',3.3,.8,-14,1.2); put('tulips',4.9,.5,0,1.1); put('teacup',2.6,-.9,-10,.7); put('babypenguin' if False else 'bear',-.6,-1.6,-8,.8); put('sunflower',-5.4,.4,0,1.2)
@scene(17)
def _(): room('#93ad4c','#f2a25c'); hills(('#7b9a45','#c98044','#a9b85a')); lt('#8a4f32',[(0,0),(2.4,0),(1.6,1.6),(.85,3.2),(.6,3.3),(0,3.0)],3.9,4.4,0,sub=2); [s(x,4.2,z,(r,.3,r),'!O') for x,z,r in ((3.9,3.3,.55),(3.6,2.9,.22),(4.25,2.7,.2))]; cloud(4.3,4.6,.8,4.2,'#f6dcc4'); put('trex',-2.3,1.0,20,1.6); put('brontosaurus',1.4,2.0,-14,1.9); put('triceratops',0,-.5,-20,1.1); put('stegosaurus',3.7,.6,-18,1.25); put('dinoegg',-3.9,-.6,10,.8); put('palmtree',-4.9,1.8,0,1.9); put('pterodactyl',-.4,2.6,0,1.1,3.4); put('babypenguin' if False else 'parasaur',2.2,-1.2,-10,.8)
@scene(18)
def _(): room('#f0d596','#74cdea'); [bx(0,3.6,.02,32,3.2,.2,'#2fa3cc',r=.05)]; cloud(-3.6,5.3,1.0); put('pirateship',2.7,3.4,-14,2.0,.1); put('palmtree',-4.4,1.4,0,2.2); put('palmtree',4.9,.9,140,1.8); put('treasurechest',-.3,.6,0,1.4); put('pirateparrot',-2.4,.6,16,1.15); put('barrel',2.1,.9,0,1.0); put('coinstack',1.4,-.7,0,.7); put('treasuremap',-1.6,-1.1,14,.8); put('crab',3.4,-.8,-16,.8); put('starfish',-3.6,-1.0,10,.6); put('seashells',.4,-1.7,-10,.6)
@scene(19)
def _(): room('#f4f7ff','#8fb8ee'); [mg('W',lambda x=x,y=y: [s(x+a,y+b*.3,.0,(r,r*.8,r*.7),'W') for a,b,r in ((-.8,0,.7),(0,.4,.95),(.9,-.2,.75))],.08,5) for x,y in ((-5,1.4),(-2.2,2.8),(1.4,3.0),(4.8,1.8),(-3.4,-1.4),(3.0,-1.6),(0,-2.0))]; put('rainbow',.2,3.9,0,2.6,.4); put('castletoy',0,1.6,-4,2.1,.5); put('unicorn',-3.0,.6,18,1.35,.35); put('pegasus',3.2,.7,-20,1.35,.35); put('balloon',-5.0,2.4,0,1.3,2.6); put('happycloud',4.8,2.4,0,1.1,3.0); put('kite',2.0,2.6,0,1.0,4.2); put('fairy',-1.2,-.8,10,.9,.4); put('moncloud',1.4,-.9,-10,.85,.4)
@scene(20)
def _(): room('#d9b46a','#4a2070'); tiles_('#f3e6cc','#7a3f9a'); [(lt('*J',[(0,0),(.46,0),(.46,.2),(.32,.4),(.29,4.6),(.42,5.0),(.46,5.4),(0,5.4)],x,3.4,0,sub=2)) for x in (-5.0,-2.3,2.3,5.0)]; [tb('*J',.10,[(x+cos(a)*1.32,3.5,5.3+sin(a)*1.1) for a in [pi*j/14 for j in range(15)]]) for x in (-3.65,0,3.65)] if False else None; pr('#b3222c',[(-.95,-3.5),(.95,-3.5),(.95,8),(-.95,8)],.04,0,1.4,.075,(90,0,0),.01); put('king',-1.1,1.6,10,1.45); put('queen',1.1,1.6,-10,1.45); put('teddybrown',-3.4,.9,18,1.2); put('botgold',3.4,.9,-18,1.2); put('trophycup',0,-.6,0,.95); put('nestingdoll',-2.2,-.9,14,.85); put('rocket',2.3,-.8,-14,1.0); put('duck',-4.7,-.2,26,.8); put('unicorn',4.8,-.1,-26,1.0); put('jackinbox',-3.4,-1.6,18,.7)
def shot(path, build, px=1200, samples=22):
    kit.reset(samples); CL.fresh(); w = bpy.context.scene.world.node_tree.nodes['Background']; w.inputs[1].default_value = 1.15
    kit.area((-7,-8,11),(0,1,1),5,2500,(1,.93,.82)); kit.area((9,-6,6),(0,1,1.5),7,700,(.78,.9,1)); kit.area((0,1,10),(0,4.8,3.4),4,900,(1,.92,.8)); kit.area((5,6,8),(0,1,1),3,500,(1,.85,.65)); build()
    d = bpy.data.cameras.new('p'); d.lens = 46; d.sensor_width = 36; o = bpy.data.objects.new('p', d); kit.C.collection.objects.link(o); sc = kit.C.scene; sc.camera = o; sc.render.resolution_x = px; sc.render.resolution_y = round(px*.64); sc.render.film_transparent = False
    from mathutils import Vector; o.location = (0,-13.6,4.1); o.rotation_euler = (Vector((0,1.2,1.92))-o.location).to_track_quat('-Z','Y').to_euler(); kit.render(path)
# ----- the bookcase: 1024 stage units wide is 10.24 clay units, seen from a little above -----
CW, PITCH, ROW = 10.24, 4.72, 1.95                                  # one category: two rows of toys, a thin board between them, and the board with the name plate
def case(z0, z1, crown=False, foot=False):
    w, dk, v, br = kit.wood('#b9773f','#7a4520',.5,0), kit.wood('#8a5128','#54301a',.5,2), kit.wood('#b9773f','#7a4520',.5,2), kit.plain('#d9a94e',.35,.4); D = 1.9; B = lambda size, m, loc, r=.05: kit.box(size, m, None, loc, r=r); h = z1-z0
    B((CW-.3,.12,h),dk,(0,D/2,(z0+z1)/2),.02); [B((.07,.04,h),kit.wood('#5f3215','#331806',.5,2),(x,D/2-.07,(z0+z1)/2),.01) for x in [-3.9+i*1.3 for i in range(7)]]
    for x in (-1,1): B((.52,D+.1,h),v,(x*(CW/2-.27),0,(z0+z1)/2),.10); B((.09,.05,h),br,(x*(CW/2-.27),-D/2-.06,(z0+z1)/2),.02)
def board(z, plate): w = kit.wood('#c58347','#83502a',.5,0); kit.box((CW-.7,2.0,.20 if not plate else .62),w,None,(0,-.05,z-(.10 if not plate else .31)),r=.06); plate and (kit.box((6.4,.08,.44),kit.plain('#e0b25a',.35,.4),None,(0,-1.09,z-.33),r=.05), [kit.ball((.06,.04,.06),kit.metal('#8a5a1c',.3),None,(x,-1.14,z-.33)) for x in (-3.05,3.05)])
def casepic(path, kind, px=1300, samples=40):
    kit.reset(samples); CL.fresh(); w = bpy.context.scene.world.node_tree.nodes['Background']; w.inputs[1].default_value = 1.0
    from mathutils import Vector
    for loc, e, col in (((-3,-6,7),2.5,(1,.92,.80)),((5,-5,4),.8,(.8,.9,1))): d = bpy.data.lights.new('s','SUN'); d.energy = e; d.angle = .12; d.color = col; o = bpy.data.objects.new('s', d); kit.C.collection.objects.link(o); o.rotation_euler = (-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    el = 9; E = kit.rad(el); lo, hi = {'unit':(-.80,PITCH-.80),'top':(-.10,1.80),'foot':(-1.35,-.02)}[kind]
    if kind == 'unit': case(-PITCH*1.4,PITCH*2.4); [(board(i*PITCH,True), board(i*PITCH+ROW+.20,False)) for i in range(-1,3)]
    elif kind == 'top': case(-5,.62); wd = kit.wood('#c58347','#83502a',.5,0); kit.box((CW,2.4,.34),wd,None,(0,-.1,.80),r=.12); kit.box((CW+.0,2.1,.20),wd,None,(0,-.05,.52),r=.07); kit.prism([(-4.6,0),(4.6,0),(4.6,.12),(2.2,.30),(.9,.62),(0,.72),(-.9,.62),(-2.2,.30),(-4.6,.12)],.3,wd,None,(0,-.6,.96),(0,0,0),.05)
    else: case(-1.0,5); wd = kit.wood('#8a4d26','#4b260f',.5,0); kit.box((CW,2.4,.5),wd,None,(0,-.1,-.92),r=.14)
    k = cos(E); mid = (lo+hi)/2; kit.camera((0,-1.0*0,mid),el,CW,px,aspect=(hi-lo)*k/CW,dist=40); kit.render(path)
QUICK = '--quick' in sys.argv
JOBS = {**{k:(lambda p, f=f: shot(p, f, 620 if QUICK else 1200, 10 if QUICK else 26)) for k, f in G.items()}, **{'case_'+k:(lambda p, k=k: casepic(p, k, 1300, 12 if QUICK else 40)) for k in ('unit','top','foot')}}
if __name__ == '__main__':
    arg = lambda n, d='': sys.argv[sys.argv.index(n)+1] if n in sys.argv else d
    if sys.argv[1] == 'pack':
        from PIL import Image; src = sys.argv[2]; root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'app'); os.makedirs(root+'/scenes', exist_ok=True); size = 0
        for k in G:
            if os.path.exists(f'{src}/{k}.png'): Image.open(f'{src}/{k}.png').convert('RGB').resize((1100, 704), Image.LANCZOS).save(f'{root}/scenes/{k}.webp', quality=82, method=6); size += os.path.getsize(f'{root}/scenes/{k}.webp')
        for k in ('case_unit','case_top','case_foot'):
            if os.path.exists(f'{src}/{k}.png'): Image.open(f'{src}/{k}.png').convert('RGBA').save(f'{root}/art/{k}.webp', quality=84, method=6)
        print('scenes', size)
    else:
        out = sys.argv[1]; os.makedirs(out, exist_ok=True); only = [x for x in arg('--only').split(',') if x]; force = arg('--force').split(','); k, n = map(int, arg('--part','0/1').split('/'))
        for i, (id, f) in enumerate([j for j in JOBS.items() if not only or any(j[0].startswith(o) for o in only)]):
            if i%n != k or (os.path.exists(f'{out}/{id}.png') and id not in force and 'all' not in force): continue
            t0 = time.time()
            try: f(f'{out}/{id}.png'); print(id, f'{time.time()-t0:.0f}s', flush=True)
            except Exception as e: import traceback; print('FAILED', id, type(e).__name__, e, traceback.format_exc()[-300:], flush=True)
