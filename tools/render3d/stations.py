"""The stations where a new car waits, one for every neighbourhood. python stations.py render DIR [name...] [test]   python stations.py pack DIR
One unit is 64 stage units; the middle of the picture's ground is the middle of the platform. Camera as on the map."""
import sys,os,math; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
from kit import *
import kit
W,H,CZ,PX=9.6,9.4,.3,112
def scene(path,build,w,h,cz,px,samples=40):
    reset(samples); lights(r=1.5,k=.9); camera((0,0,cz),30,w,round(w*px),aspect=h/w); build(); render(path); print(path,flush=True)
P=lambda c: paint(c,worn=0); toy=lambda c: plain(c,.22,.6)
def spool(x,y,z,h,r,col):
    w=wood('#d69a58','#96602c'); [cyl(r*1.55,.13,w,None,(x,y,z+.065+k*(h-.13)),bevel=.035) for k in (0,1)]; cyl(r,h-.2,P(col),None,(x,y,z+h/2),bevel=0); n=int((h-.3)/.085)
    for i in range(n): ring(r*1.02,.045,P(col),None,(x,y,z+.19+i*(h-.38)/(n-1)))
def star(R): return [(math.sin(i*math.pi/5)*(R*.48 if i%2 else R),math.cos(i*math.pi/5)*(R*.48 if i%2 else R)) for i in range(10)][::-1]
def stick(x,y,z,h,r,a,b): n=round(h/.16); [cyl(r,h/n+.004,a if i%2 else b,None,(x,y,z+(i+.5)*h/n),bevel=0) for i in range(n)]
def button(x,y,z,r,c): cyl(r,.08,P(c),None,(x,y,z),(90,0,0),bevel=.025); ring(r*.8,.022,P(c),None,(x,y-.04,z),(90,0,0)); [cyl(r*.13,.03,plain('#2a1410'),None,(x+a*r*.3,y-.045,z+b*r*.3),(90,0,0),bevel=0,n=20) for a in (-1,1) for b in (-1,1)]
def lamp(x,y,post,ball_=None):
    b=metal('#c8923c'); cyl(.13,.12,b,None,(x,y,.14)); cyl(.05,1.9,P(post),None,(x,y,1.05),bevel=0); cyl(.17,.06,b,None,(x,y,1.98)); ball((.17,.17,.21),glow(ball_ or '#ffe3a0',2.4),None,(x,y,2.2)); cyl(.19,.08,b,None,(x,y,2.42),r2=.05)
def deck(pts,rows,board,dark,edge):
    m=wood(board,dark,.7); q=m.node_tree.nodes['Principled BSDF']; q.inputs['Coat Weight'].default_value=0; q.inputs['Roughness'].default_value=.8; o=prism(pts,.16,m,None,(0,0,0),(-90,0,0),bevel=.04); L=pts+[pts[0]]
    for (a,b),(c,d) in zip(L,L[1:]): tube([(a,b,.09),(c,d,.09)],.055,P(edge),None)
    x0,x1=min(p[0] for p in pts),max(p[0] for p in pts); i=0
    while x0+.05+i*.21 < x1-.05:
        x=x0+.05+i*.21; lo,hi=rows(x); i+=1; x-x0>.04 and box((.018,hi-lo-.12,.01),plain('#3d2210',.8),None,(x,(lo+hi)/2,.085),r=.001)
def house(x0,y0,wall,base,roof,trim,awn,door='#b8322b',flat=False,board='#133f42'):
    brass,w=metal('#d8a548',.26),wood('#8a5228'); wall and box((3.5,1.2,1.75),wall,None,(x0,y0+.1,.95),r=.06); box((3.6,1.3,.3),base,None,(x0,y0+.1,.22),r=.05)
    box((.62,.06,1.15),P(door),None,(x0,y0-.52,.70),r=.03); ball(.045,brass,None,(x0+.2,y0-.57,.68),sub=3)
    box((.80,.22,.16),w,None,(x0,y0-.62,.12),r=.03)
    for dx in (-1.05,1.05): box((.80,.06,.72),w,None,(x0+dx,y0-.51,.95),r=.03); box((.64,.06,.56),glow('#ffd98a',1.0),None,(x0+dx,y0-.53,.95),r=.02); box((.05,.08,.56),w,None,(x0+dx,y0-.55,.95),r=.01); box((.64,.08,.05),w,None,(x0+dx,y0-.55,.95),r=.01)
    a,b=P(awn[0]),P(awn[1])
    for i in range(14): box((.262,1.02,.06),a if i%2 else b,None,(x0-1.70+i*.262,y0-.98,1.70),(-16,0,0),r=.02); ball((.131,.05,.13),a if i%2 else b,None,(x0-1.70+i*.262,y0-1.47,1.54),sub=4)
    if flat: box((3.8,1.5,.80),roof,None,(x0,y0+.1,2.18),r=.05)
    else: prism([(-1.95,0),(1.95,0),(1.45,.85),(-1.45,.85)],1.5,roof,None,(x0,y0+.1,1.80),bevel=.05); box((3.0,.5,.10),trim,None,(x0,y0+.1,2.68),r=.04)
    box((2.75,.14,.66),w,None,(x0-.05,y0-.86,2.30),r=.06); box((2.55,.14,.48),P(board),None,(x0-.05,y0-.90,2.30),r=.04)
def clock(x,y,rim,z=2.98):
    cyl(.40,.14,rim,None,(x,y,z),(90,0,0)); cyl(.33,.16,plain('#fbf3df'),None,(x,y-.02,z),(90,0,0),bevel=.01)
    for a,l in ((-50,.17),(30,.25)): q=empty(None,(x,y-.12,z),(0,a,0)); box((.04,.02,l),plain('#22160a'),q,(0,0,l/2),r=.005)
def bags(x,y): box((.55,.36,.42),wood('#8a5228'),None,(x,y,.30),r=.05); box((.40,.30,.30),P('#b8322b'),None,(x-.05,y+.02,.66),r=.05)
# an island between the two tracks, wider past their ends
ISLAND=[(-3.0,-1.05),(.35,-1.05),(.35,-5.6),(4.45,-5.6),(4.45,3.3),(.35,3.3),(.35,1.15),(-3.0,1.15)]; rows=lambda x: (-1.05,1.15) if x<.35 else (-5.6,3.3); X,Y=2.4,2.25; A,B=X-1.62,X+1.62; F=Y-1.28
def start():                                          # Button Bench: a small halt behind the end of the line
    deck([(-2.2,-.2),(2.2,-.2),(2.2,2.3),(-2.2,2.3)],lambda x:(-.2,2.3),'#a8703c','#6b3f1e','#f0c23c'); y=1.5; house(0,y,P('#f0dfb8'),paint('#2c6a4a'),paint('#2f7a52'),metal('#d8a548',.26),('#e8a21f','#f0dfb8'))
    for x,c in ((-1.62,'#d23b32'),(1.62,'#2f6fc4')): cyl(.06,1.5,wood('#8a5228'),None,(x,y-1.28,.83),bevel=0); [button(x,y-1.34,.32+i*.42,.19,q) for i,q in enumerate((c,'#f0b429','#3fa45c'))]
    clock(-.05,y-.80,metal('#d8a548',.26)); button(-1.35,y-.62,2.98,.30,'#d23b32'); button(1.25,y-.62,2.98,.30,'#2f6fc4')
def spools():
    deck(ISLAND,rows,'#a8703c','#6b3f1e','#f0c23c'); house(X,Y,P('#f0dfb8'),paint('#1d8a86'),paint('#1d8a86'),metal('#d8a548',.26),('#b8322b','#f0dfb8')); clock(X-.05,Y-.80,metal('#d8a548',.26)); spool(A,F,.08,1.45,.13,'#e8a21f'); spool(B,F,.08,1.45,.13,'#2f6fc4'); spool(X+1.05,Y+.35,2.55,.8,.17,'#c2352d')
    lamp(-2.7,.75,'#1d5f5c'); lamp(4.15,-2.3,'#1d5f5c'); bags(4.0,-.5); ball((.36,.36,.27),P('#cf3a30'),None,(1.0,-5.0,.33))
    for dx,dy,c in ((-.1,0,'#f0b429'),(.08,.06,'#2f6fc4'),(.06,-.1,'#f6f1e4')): tube([(1+dx,-5+dy,.45),(1+dx*2.3,-5+dy*2.3,.95)],.014,metal('#d8dde2',.2),None); ball(.05,plain(c,.3,.5),None,(1+dx*2.3,-5+dy*2.3,.97),sub=3)
BR=['#d8342c','#2f6fd0','#f2b51d','#2fa04c','#ef7d1a','#8a49b8']
def brick(x,y,z,w,d,c,studs=True,h=.36): box((w,d,h),toy(c),None,(x,y,z),r=.03,seg=3); studs and [cyl(.10,.09,toy(c),None,(x+(i-(round(w/.3)-1)/2)*.29,y+(j-(max(1,round(d/.3))-1)/2)*.29,z+h/2+.04),bevel=.015,n=28) for i in range(round(w/.3)) for j in range(max(1,round(d/.3)))]
def bricks():
    deck(ISLAND,rows,'#8d99a3','#5f6a74','#d8342c')
    for r in range(5):
        for i in range(7 if r%2 else 6): w=.58; x=X-1.75+(i+.5)*(3.5/6)-(3.5/12 if r%2 else 0); ww=w if not r%2 or 0<i<6 else w/2; x=x+(w/4 if r%2 and i==0 else -w/4 if r%2 and i==6 else 0); box((ww,1.2,.34),toy(BR[(i*2+r*3)%6]),None,(x,Y+.1,.27+r*.35),r=.025,seg=3)
    house(X,Y,None,toy('#4b5560'),toy('#2f6fd0'),None,('#d8342c','#fbf3df'),door='#2fa04c',flat=True,board='#1b2d4a')
    [cyl(.13,.12,toy('#2f6fd0'),None,(X-1.62+i*.36,Y+.1+j*.42,2.62),bevel=.02,n=32) for i in range(10) for j in (-1,0,1)]; clock(X-.05,Y-.80,toy('#f2b51d'))
    for x in (A,B): [brick(x,F,.27+i*.36,.34,.34,BR[(i+(x>X))%6],i==3) for i in range(4)]
    for i,(dx,c) in enumerate(((-1.2,'#d8342c'),(-1.2,'#f2b51d'),(1.15,'#2fa04c'))): brick(X+dx,Y+.35,2.84+(i==1)*.38,.6,.6,c)
    lamp(-2.7,.75,'#d8342c'); lamp(4.15,-2.3,'#d8342c'); brick(1.05,-5.0,.28,.9,.6,'#f2b51d'); brick(.95,-5.0,.65,.6,.6,'#d8342c'); brick(4.0,-.6,.28,.6,.6,'#8a49b8'); brick(4.0,-.6,.65,.6,.3,'#2fa04c')
def cogs():
    cop,brass,steel=metal('#c06a3c',.34),metal('#d8a548',.26),metal('#aab0b6',.3); deck(ISLAND,rows,'#6e5a78','#40304c','#c8843c'); house(X,Y,paint('#6b4a86'),cop,cop,brass,('#54386e','#e8c27a'),door='#2f7d80',board='#2a1a38')
    clock(X-.05,Y-.80,brass); g=gear(.56,14,.10,cop,None,(X-.05,Y-.70,2.98),tooth=.16); gear(.36,11,.10,steel,None,(X-1.05,Y-.74,2.98),tooth=.2,hole=.07,spokes=4); gear(.30,9,.10,brass,None,(X+.92,Y-.74,3.0),tooth=.2,hole=.07)
    for x in (A,B): cyl(.10,1.5,cop,None,(x,F,.83),bevel=0); [ring(.12,.04,brass,None,(x,F,z)) for z in (.16,.8,1.42)]; gear(.26,10,.12,brass,None,(x,F-.14,.42),tooth=.2,hole=.05)
    lathe([(0,0),(.20,0),(.18,.6),(.29,.9),(.30,1.0),(.22,1.02),(0,1.0)],cop,None,(X+1.35,Y+.4,2.45)); tube([(X-1.5,Y+.45,2.3),(X-1.5,Y+.45,3.1),(X-1.9,Y+.45,3.3)],.10,brass,None)
    lamp(-2.7,.75,'#8a4a2a'); lamp(4.15,-2.3,'#8a4a2a'); bags(4.0,-.5); gear(.45,12,.16,brass,None,(1.05,-5.0,.20),(90,0,0),tooth=.2,hole=.1,spokes=5); gear(.28,9,.14,steel,None,(1.25,-4.9,.36),(90,0,0),tooth=.2,hole=.07)
def parade():
    gold,red,white,blue=P('#f2c12e'),P('#c9283a'),P('#fbf3df'),P('#27479c'); deck(ISLAND,rows,'#a8553c','#6b2f1e','#f2c12e'); house(X,Y,white,blue,blue,gold,('#c9283a','#fbf3df'),door='#27479c',board='#5a1a30')
    clock(X-.05,Y-.80,metal('#efc24e',.2)); [prism(star(.19),.07,gold,None,(X+dx,Y-.60,2.98),bevel=.015) for dx in (-1.2,-.7,.62,1.12)]
    for x in (A,B): stick(x,F,.08,1.5,.10,red,white)
    for dx in (-1.55,1.55): cyl(.32,.6,white,None,(X+dx,Y+.35,2.50),bevel=.02); lathe([(0,0),(.41,0),(.02,.62),(0,.63)],red,None,(X+dx,Y+.35,2.8)); ball(.08,gold,None,(X+dx,Y+.35,3.46))
    lamp(-2.7,.75,'#27479c'); lamp(4.15,-2.3,'#27479c')
    for x,y,c,s in ((1.0,-5.0,'#c9283a',.62),(4.0,-.55,'#3fa45c',.54)): box((s,s*.8,s*.8),P(c),None,(x,y,.08+s*.4),r=.04); [box((.10,s*.83,s*.83),gold,None,(x,y,.08+s*.4),r=.01),box((s*1.03,.10,s*.83),gold,None,(x,y,.08+s*.4),r=.01)]; [ball((.15,.07,.10),gold,None,(x+q*.13,y,.13+s*.8),(0,-q*25,0),sub=4) for q in (-1,1)]
def buffer():
    red,brass,w=paint('#b8322b'),metal('#d8a548',.26),wood('#8a5228')
    for y in (-.45,.45): box((.14,.14,.95),w,None,(.12,y,.48),r=.03); box((.62,.12,.13),w,None,(.36,y,.42),(0,38,0),r=.03); cyl(.17,.12,brass,None,(-.12,y,.72),(0,90,0)); cyl(.07,.22,metal('#9a968f'),None,(-.02,y,.72),(0,90,0))
    box((.18,1.5,.34),red,None,(.06,0,.74),r=.05); [box((.03,.16,.36),plain('#fbf3df'),None,(-.035,y,.74),(28,0,0),r=.005) for y in (-.62,0,.62)]
ALL=dict(station1=start,station2=spools,station3=bricks,station4=cogs,station5=parade)
if __name__=='__main__':
    mode,out=sys.argv[1:3]; os.makedirs(out,exist_ok=True); names=[n for n in sys.argv[3:] if n!='test']; test='test' in sys.argv
    if mode=='render':
        for n,f in ALL.items():
            if not names or n in names: scene(f'{out}/{n}.png',f,W,H,CZ,60 if test else PX,14 if test else 40)
        if not names and not test: scene(f'{out}/buffer.png',buffer,2.4,2.4,.5,PX)
    else:
        from PIL import Image; app=os.path.join(HERE,'../../app')
        for n in ALL: p=f'{app}/cars/{n}.webp'; Image.open(f'{out}/{n}.png').save(p,quality=88,method=6,alpha_quality=85); print(n,os.path.getsize(p))
        Image.open(f'{out}/buffer.png').save(f'{app}/art/buffer.webp',quality=88,method=6,alpha_quality=85)
