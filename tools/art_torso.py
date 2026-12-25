#!/usr/bin/env python3
"""The little robot's torso, whole. robot_body.webp (art_robot.py) has paint smeared where the placard and his hands covered him in the
source picture, which shows as soon as he lifts. This keeps what was really painted and draws the rest: the chest down to a waist and
the whole gear. His arms are drawn live by app/robot.js, so none are left in the picture."""
from pathlib import Path
import math
from PIL import Image, ImageDraw, ImageFilter, ImageChops

ART = Path(__file__).resolve().parents[1] / "app" / "art"
K = 4
src = Image.open(ART / "robot_body.webp").convert("RGBA")
big = src.resize((360 * K, 360 * K), Image.LANCZOS)
P = lambda pts: [(x * K, y * K) for x, y in pts]


def shape(pts, top, bottom, edge=None):
    """A face of the torso, shaded from top to bottom."""
    m = Image.new("L", big.size, 0); ImageDraw.Draw(m).polygon(P(pts), fill=255)
    y0, y1 = min(y for _, y in pts) * K, max(y for _, y in pts) * K
    g = Image.new("RGBA", big.size); d = ImageDraw.Draw(g)
    for y in range(int(y0), int(y1) + 1):
        u = (y - y0) / max(1, y1 - y0)
        d.line((0, y, big.width, y), fill=tuple(int(a + (b - a) * u) for a, b in zip(top, bottom)) + (255,))
    g.putalpha(m)
    if edge: ImageDraw.Draw(g).line(P(pts + pts[:1]), fill=edge, width=int(1.6 * K), joint="curve")
    return g


def ball(d, x, y, r, dark, mid, light):
    for i in range(12):
        u = i / 11; rr = r * (1 - .8 * u); cx, cy = x - r * .35 * u, y - r * .4 * u
        c = [int(a + (b - a) * min(1, u * 2)) for a, b in zip(dark, mid)] if u < .5 else [int(a + (b - a) * (u - .5) * 2) for a, b in zip(mid, light)]
        d.ellipse(((cx - rr) * K, (cy - rr) * K, (cx + rr) * K, (cy + rr) * K), fill=tuple(c) + (255,))


out = Image.new("RGBA", big.size)
# waist, then the chest: front and side
out.alpha_composite(shape([(160, 196), (214, 214), (212, 238), (164, 224)], (70, 92, 94), (24, 40, 44), (14, 24, 26, 255)))
out.alpha_composite(shape([(218, 157), (240, 149), (238, 204), (214, 217)], (112, 30, 26), (56, 14, 14), (48, 12, 12, 255)))
out.alpha_composite(shape([(147, 133), (219, 157), (214, 217), (151, 196)], (170, 47, 36), (108, 26, 22), (60, 14, 12, 255)))
d = ImageDraw.Draw(out)
d.line(P([(149, 136), (217, 159)]), fill=(226, 116, 88, 255), width=2 * K)
# the gear, whole
gx, gy = 181, 176
def gear(r0, r1, n=10, turn=.12):
    return [(gx + math.cos(a) * r, gy + math.sin(a) * r) for i in range(n) for a, r in
            ((turn + math.tau * (i + f) / n, rr) for f, rr in ((0, r0), (.14, r1), (.46, r1), (.6, r0)))]
d.polygon(P([(x + 1.2, y + 2) for x, y in gear(15, 20)]), fill=(52, 14, 8, 255))
d.polygon(P(gear(15, 20)), fill=(206, 142, 48, 255))
d.line(P(gear(15, 20) + gear(15, 20)[:1]), fill=(246, 198, 100, 255), width=K, joint="curve")
ball(d, gx, gy, 9.5, (90, 56, 20), (188, 128, 42), (248, 208, 118))
ball(d, gx, gy, 4.4, (40, 24, 8), (92, 58, 20), (160, 110, 40))
for x, y in ((155, 188), (207, 207)): ball(d, x, y, 3.6, (90, 56, 20), (190, 140, 60), (255, 232, 170))
# everything of the painting that is clean: all but the smear under the chest, the torn stub on the left and the upper arm
keep = Image.new("L", big.size, 255); d2 = ImageDraw.Draw(keep)
d2.polygon(P([(100, 116), (150, 124), (146, 150), (150, 240), (100, 250)]), fill=0)
d2.polygon(P([(146, 150), (156, 143), (196, 154), (203, 162), (203, 182), (222, 190), (224, 201), (232, 204), (262, 206), (262, 250), (146, 250)]), fill=0)
d2.polygon(P([(146, 144), (160, 149), (166, 160), (168, 175), (146, 185)]), fill=0)
keep = keep.filter(ImageFilter.GaussianBlur(1.2 * K))
top = big.copy(); top.putalpha(ImageChops.multiply(big.getchannel("A"), keep))
out.alpha_composite(top)
out.resize((360, 360), Image.LANCZOS).save(ART / "robot_torso.webp", quality=93, method=6)
