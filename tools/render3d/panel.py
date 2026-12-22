"""The control board and the plates every room shares: worn enamel, brass and rivets, like the map's own furniture.
python panel.py out_dir [piece...] renders; python panel.py pack out_dir writes app/art/ui_*.webp. One unit is 100 stage units; everything faces the camera."""
import sys, os, math, random; HERE_ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE_)
W, TALL = 972, 2230                                                   # the board, and how far down it reaches on the tallest phone
SIZE = {'board':(W, TALL, 1), 'rail':(872, 122, 1), 'slot':(872, 164, 1), 'sign':(576, 116, 1.5), 'bar':(576, 104, 1.5), 'flip':(172, 224, 1.5), 'knob':(76, 76, 1.5), 'bulb':(64, 64, 1.5), 'lid':(124, 120, 1.5), 'push':(124, 120, 1.5), 'round':(108, 108, 1.5)}
def build(name, k=0):
    from kit import reset, area, camera, paint, metal, plain, glow, prism, cyl, ball, lathe, box, ring, empty, tube
    import kit
    w, h, z = SIZE[name]; w /= 100; h /= 100; big = name == 'board'; reset(40 if big else 72)
    r = max(w, h, 3); area((-.55*r, -1.1*r, .9*r+(h/2 if big else 0)), (0,0,0), 1.3*r, 36*r*r, (1,.94,.84)); area((.9*r, -1.0*r, -.2*r), (0,0,0), 1.4*r, 7*r*r, (.72,.9,1)); area((0, -2.2*r, 0), (0,0,0), 2.4*r, 3*r*r, (1,.95,.88))
    camera((0,0,0), 0, w, round(w*100*z), aspect=h/w)
    def rr(w, h, c, n=14, sg=1):                                      # a rounded rectangle's outline; sg -1 for holes
        c = min(c, w/2-.001, h/2-.001); p = []
        for cx, cy, a in ((w/2-c, h/2-c, 0), (-w/2+c, h/2-c, 90), (-w/2+c, -h/2+c, 180), (w/2-c, -h/2+c, 270)): p += [(cx+c*math.cos(math.radians(a+90*i/n)), cy+c*math.sin(math.radians(a+90*i/n))) for i in range(n+1)]
        return p[::sg]
    slab = lambda w, h, c, d, mat, y=0, bevel=.05: prism(rr(w, h, c), d, mat, None, (0, y, 0), bevel=bevel)
    frame = lambda w, h, c, t, d, mat, y=0, bevel=.045: prism(rr(w, h, c), d, mat, None, (0, y, 0), bevel=bevel, holes=(rr(w-2*t, h-2*t, max(.03, c-t), sg=-1),))
    brass, old, steel, dark = metal('#b98436', .36), metal('#7d5526', .46), metal('#8d9293', .34), plain('#04100f', .7); enamel, deep = paint('#0c3b3e', '#8a6a3a', .55), paint('#041a1c', '#6b5230', .7)
    for m in (enamel, deep): b = m.node_tree.nodes['Principled BSDF']; b.inputs['Coat Weight'].default_value = .06; b.inputs['Specular IOR Level'].default_value = .22
    def screw(x, zz, y, q=.11, turn=None):                            # a domed head with its slot at any angle
        a = random.uniform(0, 180) if turn is None else turn; cyl(q*1.3, .03, old, None, (x, y+.01, zz), (90,0,0), bevel=.01); lathe([(0,0),(q,0),(q*.96,.03),(q*.7,.062),(q*.3,.078),(0,.08)], brass, None, (x, y, zz), (90,0,0)); box((q*1.55,.05,q*.26), dark, None, (x, y-.075, zz), (0,a,0), r=.008, seg=2)
    rivet = lambda x, zz, y, q=.06: ball((q, q*.6, q), brass, None, (x, y, zz), sub=4)
    random.seed(4)
    if name == 'board':
        tall = h+3; low = (0, .2, -1.5)                               # it runs on past the bottom of the screen
        prism(rr(9.72, tall, .46), .3, old, None, low, bevel=.06); prism(rr(9.40, tall, .36), .3, enamel, None, (0, .10, -1.5), bevel=.05); prism(rr(9.70, tall, .46), .34, brass, None, (0, .02, -1.5), bevel=.075, holes=(rr(9.22, tall-.48, .30, sg=-1),))
        top = h/2; n = 11
        for x in (-4.73, 4.73):
            for j in range(1, 13): rivet(x, top-.95-j*1.72, -.16)
        for j in range(n): rivet(-3.75+7.5*j/(n-1), top-.125, -.16)
        for x in (-4.22, 4.22): screw(x, top-.62, -.09, .13)
    elif name in ('rail', 'slot'):
        frame(w-.12, h-.12, .42, .11, .22, brass, 0, .05); slab(w-.2, h-.2, .4, .1, deep, .22, .02)
        for x in (-1, 1): rivet(x*(w/2-.40), 0, .15, .05)
    elif name in ('sign', 'bar'):
        c = (h-.16)/2; slab(w-.10, h-.10, c, .2, old, .12, .05); frame(w-.12, h-.12, c, .10 if name == 'sign' else .085, .26, brass, 0, .042); slab(w-.28, h-.28, c-.05, .16, enamel, .07, .035)
        if name == 'sign': [screw(x*(w/2-.50), 0, -.02, .10) for x in (-1, 1)]
    elif name == 'round':
        cyl(.50, .2, old, None, (0,.12,0), (90,0,0), bevel=.05); ring(.455, .055, brass, None, (0,.0,0), (90,0,0)); lathe([(0,0),(.42,0),(.41,.05),(.34,.08),(0,.09)], enamel, None, (0,.06,0), (90,0,0)); tube([(.09,-.09,.20),(-.12,-.09,0),(.09,-.09,-.20)], .052, plain('#f3e6c8', .4, .3), smooth=False)
    elif name == 'flip':
        slab(1.52, 2.04, .24, .16, brass, .1, .055); slab(1.26, 1.78, .16, .1, enamel, .05, .03); frame(.62, 1.28, .30, .09, .12, steel, -.02, .035); slab(.5, 1.16, .24, .02, dark, -.012, .004)
        for x in (-.52, .52):
            for zz in (-.78, .78): screw(x, zz, -.02, .062)
        a = math.radians(-38+76*k/4); d = (0, -math.cos(a), math.sin(a)); at = lambda s: (0, .08+d[1]*s, d[2]*s); tube([at(0), at(.62)], .125, steel, radii=[.8, 1.1], smooth=False); ball(.255, paint('#b5241c', '#d79a58', .2, worn=0), None, at(.74))
    elif name == 'knob': cyl(.33, .1, old, None, (0,.1,0), (90,0,0), bevel=.03); lathe([(0,0),(.29,0),(.31,.05),(.30,.13),(.24,.20),(.13,.235),(0,.24)], brass, None, (0,.06,0), (90,0,0), sub=1); ring(.19, .018, old, None, (0,-.14,0), (90,0,0))
    elif name == 'bulb': cyl(.27, .1, old, None, (0,.1,0), (90,0,0), bevel=.03); ring(.215, .05, brass, None, (0,.03,0), (90,0,0)); ball((.185,.13,.185), [plain('#26392f', .12, .9), glow('#58d83a', 1.1)][k], None, (0,.02,0)); ball((.045,.02,.035), glow('#f4ffe8', 1.6 if k else .5), None, (-.06,-.105,.07), sub=3)
    elif name == 'lid':
        slab(1.12, 1.08, .16, .16, paint('#d99a16', '#5b3a12', .38), .02, .045)
        for j in range(-3, 4): x = j*.40; box((.17, .012, 1.9), paint('#1c1712', '#8a6a3a', .45), None, (x, -.063, 0), (0,40,0), r=.004, seg=1)
        frame(1.14, 1.10, .17, .075, .17, brass, -.035, .03)
        for x in (-.47, .47): rivet(x, .45, -.12, .038); rivet(x, -.45, -.12, .038)
    elif name == 'push': slab(1.12, 1.08, .16, .14, old, .1, .045); ring(.40, .06, brass, None, (0,-.0,0), (90,0,0)); lathe([(0,0),(.35,0),(.35,.12),(.31,.19),(.2,.225),(0,.235)], paint('#b3170f', '#d79a58', .24, worn=0), None, (0,.02,0), (90,0,0), sub=1)
FRAMES = {'flip':5, 'bulb':2}
def pack(out):
    from PIL import Image, ImageChops, ImageDraw
    art = os.path.join(HERE_, '..', '..', 'app', 'art')
    for n in SIZE:
        ims = [Image.open(f'{out}/{n}{k}.png').convert('RGBA') for k in range(FRAMES.get(n, 1))]; w, h = ims[0].size
        if n == 'lid': m = Image.new('L', (w, h)); ImageDraw.Draw(m).rounded_rectangle([w/2-85, h/2-82, w/2+85, h/2+82], 25, fill=255); ims[0].putalpha(ImageChops.multiply(ims[0].getchannel('A'), m))   # the stripes end at the rim
        im = Image.new('RGBA', (w*len(ims), h)); [im.paste(q, (i*w, 0)) for i, q in enumerate(ims)]
        im.save(f'{art}/ui_{n}.webp', quality=80 if n == 'board' else 88, method=6, alpha_quality=90); print(n, im.size, os.path.getsize(f'{art}/ui_{n}.webp'))
if __name__ == '__main__':
    if sys.argv[1] == 'pack': pack(sys.argv[2])
    else:
        from kit import render
        for n in sys.argv[2:] or SIZE:
            for k in range(FRAMES.get(n, 1)): build(n, k); render(f'{sys.argv[1]}/{n}{k}.png')
