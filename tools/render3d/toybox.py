"""Renders the clay toys and packs one sheet per shelf.  python toybox.py render out-dir [--only shelf,shelf] [--part k/n] [--force id,id]
python toybox.py pack out-dir : writes app/toys/<shelf>.webp (4 x 3 squares of 320, each toy standing on the bottom edge) and app/toys/shelves.json"""
import sys, os, json, time, importlib; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import clay
for m in sorted(f[:-3] for f in os.listdir(os.path.dirname(os.path.abspath(__file__))) if f.startswith('shelf_') and f.endswith('.py')): importlib.import_module(m)
CELL, COLS = 320, 4; ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
def arg(name, default=''): return sys.argv[sys.argv.index(name)+1] if name in sys.argv else default
def sheet(q, src, cell=CELL, cols=COLS, back=(0,0,0,0)):
    from PIL import Image
    rows = -(-len(q['toys'])//cols); out = Image.new('RGBA', (cell*cols, cell*rows), back)
    for i, (id, *_r) in enumerate(q['toys']):
        p = f'{src}/{id}.png'
        if not os.path.exists(p): continue
        im = Image.open(p).convert('RGBA'); im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 5 else 0).getbbox()); k = min(1, (cell-6)/max(im.size)); im = im.resize((round(im.width*k), round(im.height*k)), Image.LANCZOS) if k < 1 else im
        out.alpha_composite(im, (i%cols*cell+(cell-im.width)//2, i//cols*cell+cell-3-im.height))
    return out
if __name__ == '__main__':
    mode, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True); only = [x for x in arg('--only').split(',') if x]; force = [x for x in arg('--force').split(',') if x]; k, n = map(int, arg('--part', '0/1').split('/'))
    if mode == 'render':
        jobs = [t for q in clay.SHELVES if not only or q['id'] in only for t in q['toys']]
        for i, (id, name, build, elev) in enumerate(jobs):
            if i%n != k: continue
            t0 = time.time()
            try: clay.shoot(f'{out}/{id}.png', build, elev=elev, force=id in force); dt = time.time()-t0; dt > .01 and print(id, f'{dt:.1f}s', flush=True)
            except Exception as e: print('FAILED', id, type(e).__name__, e, flush=True)
    elif mode == 'look':                                       # one contact sheet per shelf, for checking by eye
        for q in clay.SHELVES:
            if not only or q['id'] in only: sheet(q, out, 200, 6, (64,72,74,255)).convert('RGB').save(f'{out}/_{q["id"]}.png')
    else:
        dest = os.path.join(ROOT, 'app/toys'); os.makedirs(dest, exist_ok=True); size = 0
        ORDER = ('critters rides treats dogs classics cars cats flowers candy teddies ocean robots breakfast farm dollhouse sky story safari music fruit railway monsters birds sewing cakes space woods beach '
                 'machines garden circus frozen tea dinos hats harbor veggies village bugs sports pirates diner weather town camp school tools wonders legends').split()   # surprise toys come from the first shelves with gaps, so themes take turns
        clay.SHELVES.sort(key=lambda q: ORDER.index(q['id']) if q['id'] in ORDER else 99)
        for q in clay.SHELVES: p = f'{dest}/{q["id"]}.webp'; sheet(q, out).save(p, quality=80, method=6, alpha_quality=80); size += os.path.getsize(p)
        json.dump([{**{a:b for a, b in q.items() if a != 'toys'}, 'items':[[t[0], t[1]] for t in q['toys']]} for q in clay.SHELVES], open(f'{dest}/shelves.json', 'w'), separators=(',', ':'), ensure_ascii=False); print(len(clay.SHELVES), 'shelves', sum(len(q['toys']) for q in clay.SHELVES), 'toys', f'{size/1e6:.2f} MB')
