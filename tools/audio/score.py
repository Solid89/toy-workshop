"""Tunes are written in ABC (letters for notes, "C" in quotes for chords) and arranged here for the recorded orchestra."""
import re, math, random
from fractions import Fraction as Fr
from orchestra import *
SHARPS = 'FCGDAEB'; KEYS = {'C':0,'G':1,'D':2,'A':3,'E':4,'B':5,'F':-1,'Bb':-2,'Eb':-3,'Ab':-4,'Am':0,'Em':1,'Bm':2,'F#m':3,'C#m':4,'Dm':-1,'Gm':-2,'Cm':-3,'Fm':-4,'Ddor':0,'Ador':1,'Gdor':-1,'Edor':2,'Gmix':0,'Dmix':1,'Flyd':0,'Clyd':1}
CHORD = {'':(0,4,7),'m':(0,3,7),'7':(0,4,7,10),'m7':(0,3,7,10),'maj7':(0,4,7,11),'6':(0,4,7,9),'m6':(0,3,7,9),'dim':(0,3,6),'dim7':(0,3,6,9),'m7b5':(0,3,6,10),'aug':(0,4,8),'sus4':(0,5,7),'7sus4':(0,5,7,10),'9':(0,4,7,10,14),'add9':(0,4,7,14)}
def pc(n): return (NAMES[n[0]]+{'#':1,'b':-1}.get(n[1:2], 0))%12
def chord(c):
    if c == 'N': return 0, (), 0                               # no chord: the tune plays alone
    m = re.match(r'^([A-G][#b]?)([^/]*)(?:/([A-G][#b]?))?$', c); r = pc(m[1]); return r, tuple((r+i)%12 for i in CHORD[m[2]]), pc(m[3]) if m[3] else r
class Tune:
    """Notes as (start in beats, length in beats, midi) and chords as (start, length, name). `beat` is the length of one beat in whole notes."""
    def __init__(s, abc, key='C', L='1/8', meter='4/4', beat='1/4'):
        s.key, s.meter, s.beat = key, meter, Fr(beat); num, den = map(int, meter.split('/')); s.bar = Fr(num, den)/s.beat; unit = Fr(L)/s.beat; k = KEYS[key]; sig = {c: (1 if k > 0 else -1) for c in (SHARPS[:k] if k > 0 else SHARPS[::-1][:-k] if k < 0 else '')}
        s.notes, s.chords, s.bars = [], [], []; t = Fr(0); acc = {}; tie = False; trip = 0; start = Fr(0); brk = Fr(1)
        tok = re.compile(r'\s+|"([^"]+)"|(\|)|(\(3)|([_^=]*)([A-Ga-gz])([,\']*)(\d*)(/?)(\d*)(-?)([<>]?)|\[([^\]]+)\](\d*)(/?)(\d*)(-?)'); i = 0
        def length(a, sl, b): return Fr(int(a) if a else 1, (int(b) if b else 2) if sl else 1)
        def pitch(ac, n, o):
            base = NAMES[n.upper()]+60+(12 if n.islower() else 0)+12*(o.count("'")-o.count(',')); k_ = (n, o)
            if ac: acc[k_] = {'^':1,'_':-1,'=':0,'^^':2,'__':-2}[ac]
            return base+acc.get(k_, sig.get(n.upper(), 0))
        while i < len(abc):
            m = tok.match(abc, i)
            if not m: raise ValueError('cannot read '+abc[i:i+20])
            i = m.end()
            if m[1]: s.chords.append([t, None, m[1]]); continue
            if m[2]:
                got = t-start; s.bars.append(got)
                if got not in (0, s.bar) and len(s.bars) > 1: raise ValueError(f'bar {len(s.bars)} has {got} beats, not {s.bar}: …{abc[max(0, i-40):i]}')
                start = t; acc = {}; continue
            if m[3]: trip = 3; continue
            if m[5] or m[12]:
                d = (length(m[7], m[8], m[9]) if m[5] else length(m[13], m[14], m[15]))*unit*brk; brk = Fr(1)
                if trip: d = d*Fr(2, 3); trip -= 1
                if m[5] and m[11]: a = Fr(3, 2) if m[11] == '>' else Fr(1, 2); d *= a; brk = 2-a
                ps = [] if m[5] == 'z' else [pitch(m[4], m[5], m[6])] if m[5] else [pitch(*q) for q in re.findall(r"([_^=]*)([A-Ga-g])([,']*)", m[12])]
                if tie and ps and s.notes and s.notes[-1][2] == ps[-1]: s.notes[-1][1] += d
                else: s.notes += [[t, d, p] for p in ps]
                tie = bool(m[10] if m[5] else m[16]); t += d
        s.len = t; s.chords = [[a, (s.chords[j+1][0] if j+1 < len(s.chords) else t)-a, c] for j, (a, _, c) in enumerate(s.chords)]
    def at(s, t):
        for a, d, c in s.chords:
            if a <= t < a+d: return c
        return s.chords[-1][2]
    def lint(s):
        """Musical proof-reading: strong-beat notes should belong to the chord or move on by step; big leaps are listed."""
        bad = []; ns = s.notes
        for j, (t, d, p) in enumerate(ns):
            if (t%1 == 0 and d >= Fr(1, 2)) or d >= 1:
                r, tones, _ = chord(s.at(t)); nx = ns[j+1][2] if j+1 < len(ns) else p
                if tones and p%12 not in tones and not (0 < abs(nx-p) <= 2 and d <= 1): bad.append(f'bar {int(t//s.bar)+1} beat {float(t%s.bar)+1:g}: {p} over {s.at(t)}')
            if j and abs(p-ns[j-1][2]) > 12: bad.append(f'bar {int(t//s.bar)+1}: leap of {p-ns[j-1][2]}')
        return bad
def voices(tune, lo, hi, n=3):
    """The chords as smooth voicings of n notes between lo and hi: each moves as little as possible from the one before."""
    import itertools; out = []; prev = None
    for a, d, c in tune.chords:
        if c == 'N': out.append((a, d, ())); continue
        r, tones, _ = chord(c); want = list(tones[:4]); want = want if n >= len(want) else ([want[0], want[1], want[3]] if len(want) > 3 else want)[:n]; pool = [p for p in range(lo, hi+1) if p%12 in tones]; best = None
        for v in itertools.combinations(pool, n):
            if not set(w for w in want) <= {q%12 for q in v} and n >= len(want): continue
            if n > 1 and min(b-a_ for a_, b in zip(v, v[1:])) < 2: continue
            cost = (sum(abs(x-y) for x, y in zip(v, prev)) if prev else abs(sum(v)/n-(lo+hi)/2)*n)+.3*abs(sum(v)/n-(lo+hi)/2)+.15*(v[-1]-v[0])
            if best is None or cost < best[0]: best = (cost, v)
        v = best[1] if best else tuple(pool[:n]); out.append((a, d, v)); prev = v
    return out
class Band:
    """Lays a tune out in time for the recorded players. Every part is one call; `when` limits it to some passes or bars."""
    def __init__(s, tune, bpm, times=1, seed=1, swing=0, tail=4.0): s.t, s.spb, s.times, s.swing = tune, 60/bpm, times, swing; s.rng = random.Random(seed); s.L = float(tune.len)*s.spb*times; s.m = Mix(s.L, tail)
    def sec(s, b): b = float(b); w = math.floor(b); f = b-w; return (w+(f if not s.swing else f*(1+s.swing) if f <= .5 else .5+.5*s.swing+(f-.5)*(1-s.swing)))*s.spb
    def passes(s, when):
        for k in range(s.times):
            if when is None or k in when: yield k, k*s.t.len
    def hit(s, name, m, b, d, vel, **o): j = s.rng.gauss(0, .004); s.m.play(name, int(m), max(0, s.sec(b)+j), float(d)*s.spb, min(1, max(.12, vel*(1+s.rng.gauss(0, .05)))), turn=s.rng.randrange(8), **o)
    def tune(s, name, oct=0, vel=.75, when=None, bars=None, short=1.0, every=None, double=None, below=False, **o):
        s.m.leading = not below
        for k, off in s.passes(when):
            for t, d, p in s.t.notes:
                bar = int(t//s.t.bar)
                if bars and not any(a <= bar < b for a, b in bars): continue
                acc = 1.0 if t%s.t.bar == 0 else .93 if t%1 == 0 else .84
                if below:                                      # the nearest chord note at least a minor third under the tune
                    tones = chord(s.t.at(t))[1]; p = next((q for q in range(p-3, p-14, -1) if q%12 in tones), None)
                    if p is None: continue
                s.hit(name, p+12*oct, off+t, d*Fr(short).limit_denominator(20), vel*acc, **o); double is not None and s.hit(name, p+12*double, off+t, d*Fr(short).limit_denominator(20), vel*acc*.7, **o)
        s.m.leading = False
    def bass(s, name, pattern, lo=36, vel=.7, when=None, bars=None, **o):
        """pattern: one bar as steps such as '1 . 5 .' (1 root, 5 fifth, 8 octave, 3 third, - hold, . rest)"""
        steps = pattern.split(); u = s.t.bar/len(steps)
        for k, off in s.passes(when):
            for b in range(int(s.t.len/s.t.bar)):
                if bars and not any(x <= b < y for x, y in bars): continue
                for i, q in enumerate(steps):
                    if q in '.-': continue
                    t = b*s.t.bar+i*u; r, tones, root = chord(s.t.at(t))
                    if not tones: continue
                    fresh = any(c[0] == t for c in s.t.chords); p = {'1':root,'3':tones[1],'5':tones[2],'8':root,'7':tones[-1]}[q[0]] if not fresh else root; m = lo+(p-lo)%12+(12 if q[0] == '8' and not fresh else 0); n = 1
                    while i+n < len(steps) and steps[i+n] == '-': n += 1
                    s.hit(name, m, off+t, u*n, vel*(1 if i == 0 else .85), **o)
    def comp(s, name, pattern, lo=55, hi=74, n=3, vel=.5, when=None, bars=None, roll=0, **o):
        """pattern: one bar of steps: x whole chord, 1 2 3 4 single notes from the bottom, . rest, - hold"""
        steps = pattern.split(); u = s.t.bar/len(steps); vs = voices(s.t, lo, hi, n)
        for k, off in s.passes(when):
            for b in range(int(s.t.len/s.t.bar)):
                if bars and not any(x <= b < y for x, y in bars): continue
                for i, q in enumerate(steps):
                    if q in '.-': continue
                    t = b*s.t.bar+i*u; v = next(v for a, d, v in vs if a <= t < a+d); m = 1
                    if not v: continue
                    while i+m < len(steps) and steps[i+m] == '-': m += 1
                    ps = v if q[0] == 'x' else [v[(int(c)-1)%len(v)]+12*((int(c)-1)//len(v)) for c in q]
                    for j, p in enumerate(ps): s.hit(name, p, off+t+Fr(j*roll, 1000), u*m, vel*(1 if i == 0 else .86), **o)
    def pad(s, name, lo=55, hi=76, n=3, vel=.45, when=None, bars=None, **o):
        for k, off in s.passes(when):
            for a, d, v in voices(s.t, lo, hi, n):
                if bars and not any(x <= a//s.t.bar < y for x, y in bars): continue
                for p in v: s.hit(name, p, off+a, d, vel, **o)
    def drum(s, what, pattern, vel=.6, when=None, bars=None, gain=1, pan=0, send=.12, long=2.0, rate=1):
        """pattern: one bar of steps: X loud, x normal, o soft, . rest"""
        steps = [c for c in pattern if c not in ' |']; u = s.t.bar/len(steps); xs = [shift(sample(f), rate)[:int(long*SR)] for f in what]; xs = [x*(.1/loud(x)) for x in xs]
        for k, off in s.passes(when):
            for b in range(int(s.t.len/s.t.bar)):
                if bars and not any(x <= b < y for x, y in bars): continue
                for i, q in enumerate(steps):
                    if q != '.': s.m.add(xs[s.rng.randrange(len(xs))], max(0, s.sec(off+b*s.t.bar+i*u)+s.rng.gauss(0, .003)), gain*(vel*{'X':1.3,'x':1,'o':.55}[q])**1.4, pan, send)
    def one(s, what, beat, vel=.6, gain=1, pan=0, send=.2, long=6.0, rate=1): x = shift(sample(what), rate)[:int(long*SR)]; s.m.add(x*(.1/loud(x)), max(0, s.sec(beat)), gain*vel**1.4, pan, send)
    def balance(s): L = s.m.n; return lufs(s.m.lead[:L])-lufs(s.m.dry[:L]-s.m.lead[:L])   # how far the tune stands above the rest, in dB
    def finish(s, target=-19, loop=True, room_=(1.3, 5200), ratio=2.0, stand=(.5, 5)):
        k = 10**((max(stand[0], min(stand[1], b := s.balance()))-b)/20); more = s.m.lead*(k-1); s.m.dry += more; s.m.wet += more*.26; s.m.lead += more   # the tune is always clearly in front
        return squeeze(s.m.out(loop, room_), target, ratio, loop)
def V(p): return 'vcsl/Idiophones/Struck Idiophones/'+p
def P(p): return 'vsco/Percussion/'+p
WOOD = [V('Woodblock/wood_click_mp.wav'), V('Woodblock/wood_click2_mp.wav')]; WOODL = [V('Woodblock/wood_click3_vl1.wav')]; CLAVE = [V('Claves/Claves1_Hit_v2_rr1_Mid.wav')]
SHAKE = [V(f'Shaker, Small/Mid_ShakerDouble_{d}_rr{k}.wav') for d in ('Down','Up') for k in (1,2)]; TAMB = [V('Tambourine 1/Tamb1_Hit_v1_rr1_Mid.wav'), V('Tambourine 1/Tamb1_Shake_rr1_Mid.wav')]; TRI = [V('Triangles/Legacy/1/triangle1_hit_mp.wav')]; TRIM = [V('Triangles/Legacy/1/triangle1_hit_mp_muted1.wav'), V('Triangles/Legacy/1/triangle1_hit_mp_muted2.wav')]
SLEIGH = [V('Sleigh Bells/Sleighbells_Hit_rr1_Mid.wav'), V('Sleigh Bells/Sleighbells_Hit_rr2_Mid.wav')]; HAT = [V('Hi-Hat Cymbal/HiHat_HitC_v1_rr1_Mid.wav'), V('Hi-Hat Cymbal/HiHat_HitC_v1_rr2_Mid.wav')]; CLAP = [V(f'Claps/Clap_rr{k}.wav') for k in (1,2,3,4)]
CAJ = [V('Cajon/Cajon_hit1_mp_rr1.wav'), V('Cajon/Cajon_hit1_mp_rr2.wav')]; CAJS = [V('Cajon/Cajon_hit3_mp_rr1.wav'), V('Cajon/Cajon_hit3_mp_rr2.wav')]; COW = [V('Cowbells/Cowbell1_Muted_v2_rr1_Mid.wav')]; LOG = [V('Slit Drum/LogDrumLo_MedM_v2_rr1_Sum.wav')]; LOGH = [V('Slit Drum/LogDrumHi_MedM_v2_rr1_Sum.wav')]; FING = [V('Finger Cymbals/Fing_Cymb.wav')]
BD = [P('BDrumNewhit_v3_rr1_Sum.wav'), P('BDrumNewhit_v3_rr2_Sum.wav')]; BDL = [P('BDrumNewhit_v5_rr1_Sum.wav')]; TICK = [V('Claves/Claves2_Hit_v1_rr1_Mid.wav')]
