"""The app icon: the robot, up close and waving, in front of a sunburst. python icon.py out_dir -> robot.png; python icon.py pack out_dir -> offline/icon-*.png"""
import sys, os, math; HERE_ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE_)
def render_(out):
    from kit import reset, lights, camera, render, area
    import robot as R
    reset(96); lights(); area((0,-7,2.2), (0,0,2.4), 4, 160, (1,.95,.9)); r = R.Robot(); r.parts()
    p = dict(R.REST, yaw=-10, headyaw=6, headroll=-6, lh=(-1.16,-.52,2.35), lhd=(-.30,-.1,1), lc=.03, rh=(1.02,-.42,1.05), look=(.02,-.06), mouth='grin', brow=.9, browa=-8, tilt=-3); p.update(x=0, y=0, z=0); r.pose(**p)
    camera((.02,0,2.42), 6, 2.96, 1024); render(f'{out}/robot.png')
def pack(out):
    from PIL import Image, ImageDraw, ImageFilter
    N = 1024; hexa = lambda c: tuple(int(c[i:i+2], 16) for i in (1,3,5)); mix = lambda a, b, t: tuple(round(x+(y-x)*t) for x, y in zip(a, b))
    def ground(n=N):
        im = Image.new('RGB', (n, n)); d = ImageDraw.Draw(im); a, b = hexa('#ffd257'), hexa('#ea6a14')
        for i in range(n, 0, -2): d.ellipse([n/2-i, n*.55-i, n/2+i, n*.55+i], fill=mix(a, b, min(1, i/(n*.78))))
        rays = Image.new('L', (n, n)); q = ImageDraw.Draw(rays)
        for k in range(14): t = math.tau*k/14+.1; q.polygon([(n/2, n*.55)]+[(n/2+math.cos(t+s)*n, n*.55+math.sin(t+s)*n) for s in (-.11, .11)], fill=70)
        im.paste((255,240,190), mask=rays.filter(ImageFilter.GaussianBlur(3))); return im
    bot = Image.open(f'{out}/robot.png').convert('RGBA'); dest = os.path.join(HERE_, '..', '..', 'offline')
    def face(scale, foot=1):                                      # how much of the square he fills, and where he is cut off
        w = round(N*scale); b = bot.resize((w, w), Image.LANCZOS); im = Image.new('RGBA', (N, N)); at = ((N-w)//2, round(N*foot)-w); sh = Image.new('RGBA', (N, N)); sh.paste((70,20,0,150), at, b.getchannel('A')); im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(22)), (0, 0)); im.alpha_composite(b, at); foot < 1 and im.paste((0,0,0,0), (0, round(N*foot), N, N)); return im
    full = ground().convert('RGBA'); full.alpha_composite(face(1.0)); full = full.convert('RGB')
    for n in (512, 192, 180): full.resize((n, n), Image.LANCZOS).save(f'{dest}/icon-{n}.png', optimize=True)
    full.save(os.path.join(HERE_, '..', '..', 'ios', 'App', 'Assets.xcassets', 'AppIcon.appiconset', 'icon.png'), optimize=True)
    safe = ground().convert('RGBA'); safe.alpha_composite(face(.80)); safe.convert('RGB').resize((512, 512), Image.LANCZOS).save(f'{dest}/icon-mask-512.png', optimize=True)   # Android trims this one to its own shape
    ground().resize((432, 432), Image.LANCZOS).save(f'{out}/back.png'); face(.70, .88).resize((432, 432), Image.LANCZOS).save(f'{out}/front.png')   # the two layers of Android's own icon
if __name__ == '__main__': pack(sys.argv[2]) if sys.argv[1] == 'pack' else render_(sys.argv[1])
