"""Create original repeatable grayscale relief tiles, with no external assets or dependencies.

The CSS tint and lighting are independent of the generated yarn and leather relief.
"""
import math, random, struct, zlib
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
TAU=math.tau

def write_png(path, size, pixels):
    def chunk(name,data):
        return struct.pack('>I',len(data))+name+data+struct.pack('>I',zlib.crc32(name+data)&0xffffffff)
    scan=b''.join(b'\0'+bytes(pixels[y*size:(y+1)*size]) for y in range(size))
    path.write_bytes(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',size,size,8,0,0,0,0))+chunk(b'IDAT',zlib.compress(scan,9))+chunk(b'IEND',b''))

def byte(n): return round(max(0,min(255,n)))

def weave():
    # Each crossing alternates which rounded thread lies above the other.
    # Random per-thread tones and cross-section highlights avoid a graph-paper grid.
    n=320; period=10; count=n//period
    rng=random.Random(1501)
    warp=[rng.uniform(-23,23) for _ in range(count)]
    weft=[rng.uniform(-26,26) for _ in range(count)]
    cross=[[rng.uniform(-11,11) for _ in range(count)] for _ in range(count)]
    pixels=[]
    for y in range(n):
        j=y//period; v=(y%period+.5)/period
        for x in range(n):
            i=x//period; u=(x%period+.5)/period
            horizontal=(i+j)%2==0
            transverse,along,tone=(v,u,weft[j]) if horizontal else (u,v,warp[i])
            # Broad round top, sharper shaded valley at the thread edges, fine fibers.
            r=math.sin(math.pi*transverse)
            under=math.sin(math.pi*along)
            light=math.sin(math.pi*max(0,min(1,transverse+.12)))
            groove=6*math.sin(TAU*transverse*3+.7*math.sin(TAU*along))
            relief=31+125*r**.64+30*light-22*(1-under)+tone+cross[j][i]+groove
            pixels.append(byte(relief+rng.uniform(-8,8)))
    return n,pixels

def leather():
    # Periodic irregular grain: shallow pores plus short creases, not woven fibers.
    n=256; rng=random.Random(1502)
    waves=[(rng.randint(-27,27),rng.randint(-27,27),rng.random()*TAU,rng.uniform(2,12)) for _ in range(18)]
    pores=[(rng.randrange(n),rng.randrange(n),rng.uniform(.7,2.3),rng.uniform(8,22)) for _ in range(220)]
    values=[]
    for y in range(n):
        for x in range(n):
            v=128+sum(a*math.sin(TAU*(kx*x+ky*y)/n+p) for kx,ky,p,a in waves)/3
            values.append(v+rng.uniform(-7,7))
    for x,y,r,depth in pores:
        extent=math.ceil(r*2)
        for dy in range(-extent,extent+1):
            for dx in range(-extent,extent+1):
                d=(dx*dx+dy*dy)/(r*r)
                values[((y+dy)%n)*n+(x+dx)%n]-=depth*math.exp(-d)
    return n,[byte(v) for v in values]

if __name__=='__main__':
    for filename,generator in [('Canvas_Weave.png',weave),('Leather_Grain.png',leather)]:
        size,pixels=generator()
        write_png(ROOT/'assets'/filename,size,pixels)
        print(filename,size,'x',size)
