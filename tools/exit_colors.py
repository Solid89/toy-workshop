# Recolors the cut-out yellow exits (tools/exit_art.py) to every exit color, keeping the picture's light and shade.
from PIL import Image
import colorsys, re, os
paint = dict(re.findall(r"(\w+):'#(\w{6})'", re.search(r"const PAINT=\{(.*?)\}", open('app/draw.js').read()).group(1))); paint['iron'] = '4d585b'
del paint['wood']
hsv = lambda h: colorsys.rgb_to_hsv(*[int(h[i:i+2], 16)/255 for i in (0, 2, 4)])
base = hsv('f6b12c')   # the middle color of the pictures
for side in ('left', 'right', 'top', 'bottom'):
    im = Image.open(f'app/art/exit_{side}.webp').convert('RGBA')
    for name, hexa in paint.items():
        t = hsv(hexa); out = im.copy(); px = out.load()
        for y in range(out.height):
            for x in range(out.width):
                r, g, b, a = px[x, y]
                if not a: continue
                h, s, v = colorsys.rgb_to_hsv(r/255, g/255, b/255)
                R, G, B = colorsys.hsv_to_rgb((t[0]+(h-base[0])*.3) % 1, min(1, s*t[1]/base[1]), min(1, v*t[2]/base[2]))
                px[x, y] = (round(R*255), round(G*255), round(B*255), a)
        out.save(f'app/art/exit_{side}_{name}.webp', quality=90, method=6)
    os.remove(f'app/art/exit_{side}.webp')
print(sorted(paint))
