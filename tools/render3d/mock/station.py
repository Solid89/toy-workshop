import sys,os,math; sys.path.insert(0,'/home/user/tw35/repo/tools/render3d')
from kit import *
import kit
# One unit is 64 stage units; the middle of the picture's ground is the platform's middle. Camera as on the map.
PX=112
def shot(path,build,w,h,cz,samples=40):
    reset(samples); lights(r=1.5,k=.9); camera((0,0,cz),30,w,round(w*PX),aspect=h/w); build(); render(path); print(path,flush=True)
def spool(x,y,z,h,r,col,par=None):
    q=empty(par,(x,y,z)); w=wood('#d69a58','#96602c')
    for k in (0,1): cyl(r*1.55,.13,w,q,(0,0,.065+k*(h-.13)),bevel=.035)
    cyl(r,h-.2,paint(col,worn=0),q,(0,0,h/2),bevel=0); n=int((h-.3)/.085)
    for i in range(n): ring(r*1.02,.045,paint(col,worn=0),q,(0,0,.19+i*(h-.38)/(n-1)))
def deck():
    # the platform: an island between the two tracks, wider past their ends. Units, y away from us.
    pts=[(-3.0,-1.05),(.35,-1.05),(.35,-5.6),(4.45,-5.6),(4.45,3.3),(.35,3.3),(.35,1.15),(-3.0,1.15)]
    W=wood('#a8703c','#6b3f1e',.7); W.node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value=0; W.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.8
    o=prism(pts,.16,W,None,(0,0,0),(-90,0,0),bevel=.04); o.rotation_euler=(rad(-90),0,0); o.location=(0,0,.0)
    # prism lies in XZ facing -Y; laid flat its z becomes y
    edge=paint('#f0c23c',worn=0); P=pts+[pts[0]]
    for (a,b),(c,d) in zip(P,P[1:]): tube([(a,b,.09),(c,d,.09)],.055,edge,None)
    dark=plain('#3d2210',.8)
    for i in range(-14,22):
        x=i*.21; lo,hi=(-1.05,1.15) if x<.35 else (-5.6,3.3)
        if -2.95<x<4.4: box((.018,hi-lo-.12,.01),dark,None,(x,(lo+hi)/2,.085),r=.001)
def lamp(x,y):
    b=metal('#c8923c'); cyl(.13,.12,b,None,(x,y,.14)); cyl(.05,1.9,paint('#1d5f5c'),None,(x,y,1.05),bevel=0); cyl(.17,.06,b,None,(x,y,1.98)); ball((.17,.17,.21),glow('#ffe3a0',2.4),None,(x,y,2.2)); cyl(.19,.08,b,None,(x,y,2.42),r2=.05)
def house():
    x0,y0=2.4,2.25; cream,teal,red,brass,w=paint('#f0dfb8',worn=0),paint('#1d8a86'),paint('#b8322b'),metal('#d8a548',.26),wood('#8a5228')
    box((3.5,1.2,1.75),cream,None,(x0,y0+.1,.95),r=.06); box((3.6,1.3,.3),teal,None,(x0,y0+.1,.22),r=.05)
    # door and windows
    box((.62,.06,1.15),red,None,(x0,y0-.52,.70),r=.03); ball(.045,brass,None,(x0+.2,y0-.57,.68),sub=3)
    for dx in (-1.05,1.05): box((.80,.06,.72),w,None,(x0+dx,y0-.51,.95),r=.03); box((.64,.06,.56),glow('#ffd98a',1.0),None,(x0+dx,y0-.53,.95),r=.02); box((.05,.08,.56),w,None,(x0+dx,y0-.55,.95),r=.01); box((.64,.08,.05),w,None,(x0+dx,y0-.55,.95),r=.01)
    # striped awning held by two spools of thread
    for i in range(14): box((.262,1.02,.06),red if i%2 else cream,None,(x0-1.70+i*.262,y0-.98,1.70),(-16,0,0),r=.02)
    for i in range(14): ball((.131,.05,.13),red if i%2 else cream,None,(x0-1.70+i*.262,y0-1.47,1.54),sub=4)
    for x,c in ((x0-1.62,'#e8a21f'),(x0+1.62,'#2f6fc4')): spool(x,y0-1.28,.08,1.45,.13,c)
    # roof, chimney of thread, and the board for the name
    prism([(-1.95,0),(1.95,0),(1.45,.85),(-1.45,.85)],1.5,teal,None,(x0,y0+.1,1.80),bevel=.05); box((3.0,.5,.10),brass,None,(x0,y0+.1,2.68),r=.04)
    spool(x0+1.05,y0+.35,2.55,.8,.17,'#c2352d')
    box((2.75,.14,.66),w,None,(x0-.05,y0-.86,2.30),r=.06); box((2.55,.14,.48),paint('#133f42',worn=0),None,(x0-.05,y0-.90,2.30),r=.04)
    cyl(.40,.14,brass,None,(x0-.05,y0-.80,2.98),(90,0,0)); cyl(.33,.16,plain('#fbf3df'),None,(x0-.05,y0-.82,2.98),(90,0,0),bevel=.01)
    for a,l in ((-50,.17),(30,.25)): q=empty(None,(x0-.05,y0-.92,2.98),(0,a,0)); box((.04,.02,l),plain('#22160a'),q,(0,0,l/2),r=.005)
def station():
    deck(); house(); lamp(-2.7,.75); lamp(4.15,-2.3); lamp(.65,-4.2) if 0 else None
    # luggage and a pincushion
    box((.55,.36,.42),wood('#8a5228'),None,(4.0,-.5,.30),r=.05); box((.40,.30,.30),paint('#b8322b'),None,(3.95,-.48,.66),r=.05)
    ball((.36,.36,.27),paint('#cf3a30',worn=0),None,(1.0,-5.0,.33)); [tube([(1.0+dx,-5.0+dy,.45),(1.0+dx*2.3,-5.0+dy*2.3,.95)],.014,metal('#d8dde2',.2),None) or ball(.05,plain(c,.3,.5),None,(1.0+dx*2.3,-5.0+dy*2.3,.97),sub=3) for dx,dy,c in ((-.1,0,'#f0b429'),(.08,.06,'#2f6fc4'),(.06,-.1,'#f6f1e4'))]
def buffer():
    red,brass,w=paint('#b8322b'),metal('#d8a548',.26),wood('#8a5228'); 
    for y in (-.45,.45): box((.14,.14,.95),w,None,(.12,y,.48),r=.03); box((.62,.12,.13),w,None,(.36,y,.42),(0,38,0),r=.03); cyl(.17,.12,brass,None,(-.12,y,.72),(0,90,0)); cyl(.07,.22,metal('#9a968f'),None,(-.02,y,.72),(0,90,0))
    box((.18,1.5,.34),red,None,(.06,0,.74),r=.05); [box((.03,.16,.36),plain('#fbf3df'),None,(-.035,y,.74),(28,0,0),r=.005) for y in (-.62,0,.62)]
out=sys.argv[1]; os.makedirs(out,exist_ok=True)
which=sys.argv[2:]
if 'test' in which: PX=60; shot(out+'/station_t.png',station,9.6,9.4,.3,16); shot(out+'/buffer_t.png',buffer,2.4,2.4,.5,16)
else: shot(out+'/station.png',station,9.6,9.4,.3); shot(out+'/buffer.png',buffer,2.4,2.4,.5)
