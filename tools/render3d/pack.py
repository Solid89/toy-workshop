"""Trims and packs the rendered frames into sheets for the game: python pack.py robot_frames extras (run with the bpy environment).
Writes app/art/bot_*.webp, app/art/frames.json and the other rendered sprites."""
import sys, os, json, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
import robot
from robot import SEQ, PX, BOX, ELEV, CLEAR
ART = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'app', 'art'); frames, extras = sys.argv[1:3]; SE = math.sin(math.radians(ELEV)); CE = math.cos(math.radians(ELEV)); U = 64
def sheet(name, shots):
    """shots: (image, cx, pose or None, bare)"""
    cut = []
    for im, cx, p, bare in shots:
        a = im.getchannel('A').point(lambda v: 255 if v > 5 else 0).getbbox(); ox, oy = (-cx-BOX[0])*PX, BOX[3]*PX
        cut.append((im.crop(a), ox-a[0], oy-a[1], [round(p['x']*U,1), round(-p['y']*SE*U,1), round(p['z']*U,1)] if p else [0,0,0], bare))
    W = max(1400, max(c[0].width for c in cut)+2); x = y = h = 0; meta = []; spots = []
    for c in cut:
        if x+c[0].width+2 > W: x, y, h = 0, y+h+2, 0
        spots.append((x, y)); meta.append([x, y, c[0].width, c[0].height, round(c[1],1), round(c[2],1), *c[3], int(c[4])]); x += c[0].width+2; h = max(h, c[0].height)
    out = Image.new('RGBA', (W, y+h)); [out.paste(c[0], s) for c, s in zip(cut, spots)]; out.save(f'{ART}/bot_{name}.webp', quality=86, method=6, alpha_quality=80); print(name, len(cut), out.size, os.path.getsize(f'{ART}/bot_{name}.webp')); return meta
shift = {}
for f in os.listdir(frames):
    if f.startswith('frames') and f.endswith('.txt'): shift.update((a, float(b)) for a, b in (l.split() for l in open(f'{frames}/{f}')))
read = lambda n: Image.open(f'{frames}/{n}.png').convert('RGBA'); meta = {}
only = sys.argv[3:]                                               # names of sequences: adds or replaces just those
if only: meta = json.load(open(f'{ART}/frames.json'))
for n, list_ in SEQ.items():
    if only and n not in only: continue
    shots = []
    for i, (f, a) in enumerate(list_): k = f'{n}{i:02d}'; shots.append((read(k), shift[k], f(a)[0], n in ('idle','ready','joy','giggle','dance') or (n == 'out' and a > CLEAR)))
    meta[n] = sheet(n, shots)
if not only: meta['cart'] = sheet('cart', [(read(f'cart{i:02d}'), shift[f'cart{i:02d}'], None, False) for i in range(6)])
json.dump(meta, open(f'{ART}/frames.json', 'w'), separators=(',', ':'))
if os.path.isdir(extras):
    lids = [f'chest{i:02d}' for i in range(9)]; pics = {f[:-4] for f in os.listdir(extras) if f.endswith('.png')}
    for n in sorted(n for n in pics if not n.startswith('chest')):
        im = Image.open(f'{extras}/{n}.png').convert('RGBA'); im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 5 else 0).getbbox()); im.save(f'{ART}/{n}.webp', quality=86 if n != 'bookcase' else 82, method=6, alpha_quality=80)
    if set(lids) <= pics:
        ims = [Image.open(f'{extras}/{n}.png').convert('RGBA') for n in lids]; w, h = ims[0].size; out = Image.new('RGBA', (w*3, h*3)); [out.paste(im, (i%3*w, i//3*h)) for i, im in enumerate(ims)]; out.save(f'{ART}/chest.webp', quality=84, method=6, alpha_quality=80); print('chest', w, h)
