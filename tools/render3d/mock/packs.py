import sys,os,json; sys.path.insert(0,'/home/user/tw35/repo/tools/render3d'); sys.argv=['x','r','none']
from PIL import Image
import robot
from robot import SEQ,PX,BOX,ELEV,CLEAR
import math
ART='g/app/art'; SE=math.sin(math.radians(ELEV)); U=64
src=open('/home/user/tw35/repo/tools/render3d/pack.py').read(); src=src[src.index('def sheet('):src.index('shift = {}')]; exec(src)
import glob
shift={}
for f in glob.glob('r/frames*.txt'): shift.update((a,float(b)) for a,b in (l.split() for l in open(f)))
meta=json.load(open(ART+'/frames.json')); read=lambda n: Image.open(f'r/{n}.png').convert('RGBA'); hop=lambda t:0.75*4*t*(1-t)
for n in ('into','ride','roll','out'):
    L=[(i,q) for i,q in enumerate(SEQ[n]) if n!='out' or q[1]<=CLEAR]; have=[(read(f'{n}{i:02d}'),shift[f'{n}{i:02d}'],f(a)[0],False) for i,(f,a) in L if os.path.exists(f'r/{n}{i:02d}.png')]
    if have: meta['s'+n]=sheet('s'+n,have)
if os.path.exists('r/cross11.png'): meta['cross']=sheet('cross',[(read(f'cross{i:02d}'),0,dict(x=0,y=0,z=hop(i/11)),True) for i in range(12)])
if os.path.exists('r/cart05.png'): meta['scart']=sheet('scart',[(read(f'cart{i:02d}'),0,None,False) for i in range(6)])
json.dump(meta,open(ART+'/frames.json','w'),separators=(',',':'))
for n in ('station','buffer'): Image.open(f'x/{n}.png').save(f'{ART}/{n}.webp',quality=90)
