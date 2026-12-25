# Cuts the user's four exit pictures (artwork-source/exits) out of their grey backdrop and paints out the white arrow.
from PIL import Image, ImageDraw, ImageFilter
import colorsys
for side in ('left','right','top','bottom'):
    im = Image.open(f'artwork-source/exits/{side}.png').convert('RGB'); W, H = im.size; px = im.load()
    hsv = im.convert('HSV').load()
    # the backdrop is dull, the exit is strongly coloured: flood in from the corners over everything dull
    m = Image.new('L', (W, H), 0); mp = m.load()
    for y in range(H):
        for x in range(W):
            h, s, v = hsv[x, y]
            if s > 120 and h < 50: mp[x, y] = 255
    m = m.filter(ImageFilter.MedianFilter(5))
    out = m.copy(); ImageDraw.floodfill(out, (0, 0), 128)
    a = out.point(lambda v: 0 if v == 128 else 255).filter(ImageFilter.MinFilter(3))
    box = a.getbbox(); ap = a.load()
    # the arrow: pale pixels well inside, plus its dark outline
    pale = [(x, y) for y in range(box[1]+30, box[3]-30) for x in range(box[0]+30, box[2]-30) if ap[x, y] and hsv[x, y][1] < 140 and hsv[x, y][2] > 200
            and 300 < x < 724 and 300 < y < 724]
    xs = sorted(p[0] for p in pale); ys = sorted(p[1] for p in pale); n = len(pale)
    vertical = side in ('left', 'right')
    x0, x1, y0, y1 = xs[n//500], xs[-1-n//500], ys[n//500], ys[-1-n//500]
    x0, y0, x1, y1 = x0-20, y0-20, x1+22, y1+24
    # fill along the exit's long side from the clean plate just past the arrow, keeping the shading
    if vertical:
        for x in range(x0, x1):
            p, q = px[x, y0-4], px[x, y1+4]
            for y in range(y0, y1):
                t = (y-y0)/(y1-y0); px[x, y] = tuple(round(p[i]*(1-t)+q[i]*t) for i in range(3))
    else:
        for y in range(y0, y1):
            p, q = px[x0-4, y], px[x1+4, y]
            for x in range(x0, x1):
                t = (x-x0)/(x1-x0); px[x, y] = tuple(round(p[i]*(1-t)+q[i]*t) for i in range(3))
    out = im.convert('RGBA'); out.putalpha(a); out = out.crop(box); out = out.resize((round(out.width*.34), round(out.height*.34)), Image.LANCZOS)
    out.save(f'app/art/exit_{side}.webp', quality=92, method=6); print(side, out.size, (x0, y0, x1, y1), box)
