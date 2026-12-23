"""The game's music: calm lofi hip hop. A soft electric piano, a round bass, dusty drums that lean back, a few notes of melody, tape wobble and a little
crackle. One track for every world and one for every holiday. The world tracks are original; the holidays quote old tunes from tunes.py, slowed down.
  python lofi.py SOUNDS_DIR OUT_DIR [names]"""
import sys, os, json, time, math
import orchestra; orchestra.SND = sys.argv[1] if len(sys.argv) > 1 else orchestra.SND
import score
from tunes import *
score.CHORD.update({'maj9':(0,4,7,11,14),'m9':(0,3,7,10,14),'m11':(0,3,7,10,17),'13':(0,4,10,14,21),'9sus':(0,5,10,14),'69':(0,4,7,9,14),'7b9':(0,4,7,10,13),'7#5':(0,4,8,10)})
TR = {}
def track(name, key, bpm, lead, second, abc, drums=0, chords='ep', air=None): TR[name] = dict(tune=Tune(abc, key=key), bpm=bpm, lead=lead, second=second, drums=drums, chords=chords, air=air)
track('w01', 'F', 76, 'vibes', 'guitar', '''"Fmaj9"z2A2 c3A|"Em7"G4 "A7"z2E2|"Dm9"F2A2 c3A|"Cm9"G4 "F9"z4|"Bbmaj9"z2d2 f3d|"Am7"c4 z2A2|"Gm9"B2A2 G2D2|"C13"E4 z4|
 "Bbmaj9"d3c d2f2|"C13"e4 z4|"Am7"c3A c2e2|"Dm9"d4 z4|"Bbmaj9"z2d2 c2A2|"Am7"G2A2 z4|"Gm9"B3A G2F2|"C9sus"G4 z4|''')
track('w02', 'Am', 72, 'kalimba', 'vibes', '''"Am9"e4 z2c2|"Fmaj9"A4 z4|"Dm9"z2f2 e2c2|"E7"B4 z4|"Am9"c2e2 g3e|"Fmaj9"c4 z2A2|"Dm9"c2A2 F2A2|"E7"^G4 z4|
 "Cmaj9"g3e d2e2|"Bm7b5"d4 "E7"z4|"Am9"e3c B2c2|"Gm7"d4 "C9"z4|"Fmaj9"z2a2 g2e2|"Em7"d2e2 z4|"Dm9"f2e2 c2A2|"E7"B4 z4|''', 1)
track('w03', 'G', 80, 'guitar', 'glocks', '''"Gmaj9"z2B2 d3B|"Em9"G4 z4|"Am9"c2B2 A2E2|"D13"F4 z4|"Gmaj9"B2d2 f3d|"Em9"B4 z2G2|"Am9"A2c2 e2c2|"D9sus"A4 z4|
 "Cmaj9"e3d B2G2|"Bm7"A4 z4|"Am9"c3B A2c2|"Gmaj9"B4 z4|"Cmaj9"z2e2 g2e2|"Bm7"d2B2 z4|"Am9"c2A2 G2E2|"D9sus"D4 z4|''', 2)
track('w04', 'Bb', 78, 'pizzv', 'clarinet', '''"Bbmaj9"d3c d2f2|"Gm9"d4 z4|"Cm9"z2e2 d2B2|"F13"A4 z4|"Bbmaj9"d2f2 a3f|"Gm9"d4 z2B2|"Ebmaj9"G2B2 d3B|"F9sus"c4 z4|
 "Ebmaj9"g3f d2B2|"Dm7"c4 z4|"Cm9"e3d B2G2|"Bbmaj9"F4 z4|"Ebmaj9"z2B2 d2g2|"Dm7"f2d2 z4|"Cm9"e2d2 B2G2|"F9sus"F4 z4|''', 0, 'upright')
track('w05', 'Eb', 74, 'harmon', 'vibes', '''"Ebmaj9"z4 G2B2|"Cm9"d3B G4|"Fm9"z4 A2c2|"Bb13"d4 z4|"Ebmaj9"g3f d2B2|"Cm9"G4 z4|"Abmaj9"c2e2 g3e|"Bb9sus"c4 z4|
 "Abmaj9"g3e c2B2|"Gm7"d4 z4|"Fm9"a3g e2c2|"Ebmaj9"B4 z4|"Abmaj9"z2c2 e2c2|"Gm7"B2G2 z4|"Fm9"A2G2 E2C2|"Bb9sus"F4 z4|''', 1)
track('w06', 'D', 70, 'clarinet', 'grand', '''"Dmaj9"f4 e2c2|"Bm9"d4 z4|"Em9"g3f d2B2|"A13"c4 z4|"Dmaj9"z2A2 c2e2|"Bm9"f4 z2d2|"Gmaj9"B2d2 f3d|"A9sus"e4 z4|
 "Gmaj9"b3a f2d2|"F#m7"e4 z4|"Em9"g3f d2B2|"Dmaj9"A4 z4|"Gmaj9"z2B2 d2f2|"F#m7"e2c2 z4|"Em9"d2B2 G2B2|"A9sus"A4 z4|''', 2)
track('w07', 'C', 78, 'grand', 'vibes', '''"Cmaj9"g4 e2d2|"Am9"c4 z4|"Dm9"z2f2 e2c2|"G13"B4 z4|"Cmaj9"e2g2 b3g|"Am9"e4 z2c2|"Fmaj9"A2c2 e3c|"G9sus"d4 z4|
 "Fmaj9"a3g e2c2|"Em7"d4 z4|"Dm9"f3e c2A2|"Cmaj9"G4 z4|"Fmaj9"z2A2 c2e2|"Em7"d2B2 z4|"Dm9"c2A2 F2A2|"G9sus"G4 z4|''', 0, 'upright')
track('w08', 'G', 74, 'guitar', 'harmon', '''"Em9"z2B2 d3e|"Cmaj9"d4 B4|"Am9"z2A2 c3B|"Bm7"A4 z4|"Em9"g3f d2B2|"Cmaj9"G4 z2B2|"Am9"c2B2 G2E2|"D9sus"D4 z4|
 "Cmaj9"e3d B2d2|"D13"e4 z4|"Bm7"d3B A2B2|"Em9"G4 z4|"Cmaj9"z2G2 B2d2|"Bm7"f2d2 z4|"Am9"e2c2 B2G2|"D9sus"A4 z4|''', 1)
track('w09', 'D', 72, 'vibes', 'flute', '''"Bm9"z2f2 d2c2|"Gmaj9"d4 z4|"Dmaj9"z2e2 c2A2|"A9sus"B4 z4|"Bm9"f2a2 c'3a|"Gmaj9"f4 z2d2|"Em9"g2f2 d2B2|"F#7"^A4 z4|
 "Gmaj9"d3f a2f2|"A13"e4 z4|"F#m7"c3e a2e2|"Bm9"d4 z4|"Gmaj9"z2b2 a2f2|"F#m7"e2c2 z4|"Em9"d2B2 G2F2|"A9sus"E4 z4|''', 2, 'ep', 'sea')
track('w10', 'F', 76, 'clarinet', 'glocks', '''"Fmaj9"A4 G2E2|"Dm9"F4 z4|"Gm9"z2B2 A2F2|"C13"E4 z4|"Fmaj9"c2e2 g3e|"Dm9"c4 z2A2|"Bbmaj9"d2c2 A2F2|"C9sus"G4 z4|
 "Bbmaj9"f3d c2A2|"Am7"G4 z4|"Gm9"d3c A2F2|"Fmaj9"E4 z4|"Bbmaj9"z2A2 d2f2|"Am7"e2c2 z4|"Gm9"d2B2 A2F2|"C9sus"G4 z4|''', 0, 'upright')
track('w11', 'Am', 70, 'grand', 'kalimba', '''"Am9"z2c2 e3c|"Em7"B4 z4|"Fmaj9"z2A2 c3A|"Cmaj9"G4 z4|"Dm9"f3e c2A2|"Am9"e4 z4|"Bm7b5"d2f2 a2f2|"E7"e4 z4|
 "Fmaj9"c'3a g2e2|"G13"d4 z4|"Em7"b3g d2B2|"Am9"c4 z4|"Dm9"z2f2 a2f2|"Cmaj9"e2d2 z4|"Bm7b5"d2A2 F2A2|"E7"B4 z4|''', 1)
track('w12', 'Em', 66, 'flute', 'harp', '''"Em9"B4 g2f2|"Cmaj9"e4 z4|"Am9"z2c2 e2g2|"Bm7"f4 z4|"Em9"g2f2 d2B2|"Cmaj9"d4 z4|"Am9"c2B2 G2E2|"B7"F4 z4|
 "Gmaj9"d3f a2f2|"D9sus"e4 z4|"Cmaj9"e3g b2g2|"Bm7"a4 z4|"Am9"z2g2 e2c2|"Bm7"d2B2 z4|"Cmaj9"G2B2 d2B2|"B7"A4 z4|''', 3, 'ep', 'rain')
track('w13', 'G', 78, 'kalimba', 'flute', '''"Gmaj9"d4 B2A2|"Cmaj9"G4 z4|"Gmaj9"z2B2 d2f2|"Cmaj9"e4 z4|"Bm7"f3d B2A2|"Em9"B4 z4|"Am9"c2e2 g2e2|"D13"f4 z4|
 "Em9"g3f d2B2|"Bm7"A4 z4|"Cmaj9"e3d B2G2|"Gmaj9"B4 z4|"Am9"z2c2 e2g2|"Bm7"f2d2 z4|"Cmaj9"e2d2 B2G2|"D9sus"A4 z4|''', 2)
track('w14', 'A', 74, 'guitar', 'flute', '''"Amaj9"c4 B2^G2|"F#m9"A4 z4|"Bm9"z2d2 c2A2|"E13"^G4 z4|"Amaj9"e3c B2c2|"F#m9"e4 z4|"Dmaj9"f2e2 c2A2|"E9sus"B4 z4|
 "Dmaj9"a3f e2c2|"C#m7"B4 z4|"Bm9"d3c A2F2|"Amaj9"E4 z4|"Dmaj9"z2F2 A2c2|"C#m7"e2B2 z4|"Bm9"d2c2 A2F2|"E9sus"E4 z4|''', 1, 'ep', 'sea')
track('w15', 'Cm', 72, 'harmon', 'pizzv', '''"Cm9"z2G2 B2d2|"Abmaj9"c4 z4|"Fm9"z2A2 c2e2|"G7"d4 z4|"Cm9"g3e d2B2|"Abmaj9"c4 z2G2|"Dm7b5"A2c2 f2d2|"G7#5"_e4 z4|
 "Abmaj9"g3e c2B2|"Bb13"d4 z4|"Gm7"f3d B2G2|"Cm9"e4 z4|"Fm9"z2a2 g2e2|"Ebmaj9"d2B2 z4|"Dm7b5"c2A2 F2D2|"G7"G4 z4|''', 0)
track('w16', 'Dm', 74, 'harp', 'clarinet', '''"Dm9"f3e c2A2|"Bbmaj9"d4 z4|"Gm9"z2B2 d2f2|"A7"e4 z4|"Dm9"a3f e2c2|"Bbmaj9"A4 z4|"Em7b5"G2B2 d2B2|"A7"^c4 z4|
 "Bbmaj9"f3d c2A2|"C13"e4 z4|"Am7"g3e c2A2|"Dm9"F4 z4|"Gm9"z2d2 f2a2|"Fmaj9"g2e2 z4|"Em7b5"d2B2 G2B2|"A7"A4 z4|''', 2, 'upright')
track('w17', 'C', 68, 'marimba', 'harmon', '''"Am9"z2E2 G2B2|"D13"c4 z4|"Fmaj9"z2A2 G2E2|"Cmaj9"D4 z4|"Am9"c3B G2E2|"D13"^F4 z4|"Dm9"A2c2 e2c2|"G13"B4 z4|
 "Fmaj9"c3A G2E2|"G13"A4 z4|"Em7"B3G E2D2|"Am9"E4 z4|"Fmaj9"z2A2 c2e2|"Em7"d2B2 z4|"Dm9"c2A2 F2E2|"G9sus"D4 z4|''', 1)
track('w18', 'F', 78, 'ukulele', 'vibes', '''"Fmaj9"z2c2 A2G2|"Bbmaj9"A4 z4|"Fmaj9"z2c2 e2c2|"Bbmaj9"d4 z4|"Am7"c3A G2E2|"Dm9"F4 z2A2|"Gm9"d2B2 A2F2|"C13"G4 z4|
 "Bbmaj9"d3f a2f2|"Am7"g4 z4|"Gm9"f3d B2A2|"Fmaj9"c4 z4|"Bbmaj9"z2d2 c2A2|"Am7"G2E2 z4|"Gm9"F2A2 B2d2|"C9sus"c4 z4|''', 2, 'ep', 'sea')
track('w19', 'Eb', 66, 'vibes', 'harp', '''"Ebmaj9"g4 f2d2|"Abmaj9"e4 z4|"Ebmaj9"z2d2 B2G2|"Abmaj9"c4 z4|"Gm7"d3f b2f2|"Cm9"g4 z4|"Fm9"a2g2 e2c2|"Bb13"d4 z4|
 "Abmaj9"c'3b g2e2|"Bb13"f4 z4|"Gm7"b3f d2B2|"Cm9"e4 z4|"Abmaj9"z2g2 e2c2|"Gm7"d2B2 z4|"Fm9"c2A2 G2E2|"Bb9sus"F4 z4|''', 3)
track('w20', 'D', 72, 'grand', 'flute', '''"Gmaj9"z2d2 f3d|"A13"c4 z4|"F#m7"z2c2 e3c|"Bm9"d4 z4|"Gmaj9"b3a f2d2|"A13"e4 z4|"Dmaj9"f2a2 c'2a2|"D9"=c'4 z4|
 "Gmaj9"b3f d2B2|"Gm6"_B4 z4|"Dmaj9"A3c f2c2|"B7b9"^d4 z4|"Em9"z2g2 f2d2|"F#m7"c2e2 z4|"Gmaj9"d2B2 A2F2|"A9sus"E4 z4|''', 0, 'upright')
# ----- holidays: old tunes at walking pace, with the same band -----
SOFT = {'':'69','m':'m9','7':'9'}
def quote(name, tune_, bpm, lead, second, drums=0, chords='ep', air=None):
    t = Tune.__new__(Tune); t.__dict__.update(T[tune_].__dict__); t.notes = [list(n) for n in t.notes]; t.chords = [[a, d, re.sub(r'^([A-G][#b]?)([^/]*)', lambda m: m[1]+SOFT.get(m[2], m[2]), c)] for a, d, c in t.chords]
    TR[name] = dict(tune=t, bpm=bpm, lead=lead, second=second, drums=drums, chords=chords, air=air)
quote('christmas', 'jingle', 84, 'vibes', 'glocks', 1, air='sleigh'); quote('carols', 'deck', 82, 'grand', 'vibes', 2, 'upright', 'sleigh'); quote('newyear', 'auld', 74, 'grand', 'harmon', 0, 'upright'); quote('birthday', 'birthday', 96, 'vibes', 'guitar', 4); quote('fireworks', 'yankee', 84, 'flute', 'guitar', 1)
quote('harvest', 'gifts', 76, 'guitar', 'clarinet', 2); quote('spooky', 'spooky', 76, 'pizzv', 'vibes', 0, 'upright'); quote('spring', 'minuet', 92, 'kalimba', 'flute', 4); quote('valentine', 'sweetheart', 88, 'grand', 'flute', 4)
# ----- instruments the recordings do not have -----
def env(n, a, d): t = np.arange(n)/SR; return np.minimum(1, t/a)*np.exp(-t/d)
def lp(x, f, o=2): return sosfilt(butter(o, f, fs=SR, output='sos'), x, axis=0)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x, axis=0)
def rhodes(m, dur, vel):                                       # a tine and its bar: a sine bent by another, brighter when struck harder
    n = int((dur+.5)*SR); t = np.arange(n)/SR; f = hz(m); bend = (.5+1.1*vel)*np.exp(-t/.55); y = np.sin(2*np.pi*f*t+bend*np.sin(2*np.pi*f*t))*env(n, .006, 1.9)+.05*vel*np.sin(2*np.pi*f*7.02*t)*env(n, .002, .09)+.12*np.sin(2*np.pi*f*2.002*t)*env(n, .01, .8)
    r = int(.3*SR); y[-r:] *= np.cos(np.linspace(0, math.pi/2, r))**2; return y*vel*.11
def pluck(m, dur, vel, bright=.42, body=1.6):                  # a nylon string
    f = hz(m); n = int((dur+.7)*SR); N = int(SR/f-.5); frac = SR/f-.5-N; c = (1-frac)/(1+frac); rng = np.random.default_rng(int(m*7)); b = lp(rng.uniform(-1, 1, N+400), 900+3800*bright*vel, 1)[400:]; b -= b.mean(); y = np.zeros(n+N+2); y[:N] = b; g = .5*10**(-3/(f*body*2.2)); 
    from scipy.signal import lfilter                           # y[i] = g*(y[i-N]+y[i-N-1]) through an all-pass for the exact pitch
    num = np.zeros(N+3); den = np.zeros(N+3); num[0] = 1; num[1] = c; den[0] = 1; den[1] += c; h = np.array([g, g]); ap = np.array([c, 1.]); hh = np.convolve(h, ap); den[N:N+3] -= hh; x = np.zeros(n); x[:N] = b; y = lfilter(num, den, x)
    y = y/(np.abs(y).max()+1e-9)*env(n, .003, body); r = int(.2*SR); y[-r:] *= np.linspace(1, 0, r); return y*vel*.16
def sub(m, dur, vel):                                          # the bass: nearly a sine, so a small speaker hears its second and third partial
    n = int((dur+.12)*SR); t = np.arange(n)/SR; f = hz(m); y = np.tanh(1.5*(np.sin(2*np.pi*f*t)+.34*np.sin(4*np.pi*f*t)*np.exp(-t/.5)+.16*np.sin(6*np.pi*f*t)*np.exp(-t/.25)))*np.minimum(1, t/.012)*np.exp(-t/2.6); r = int(.09*SR); y[-r:] *= np.linspace(1, 0, r); return y*vel*.13
def kick(): n = int(.34*SR); t = np.arange(n)/SR; p = 2*np.pi*(50*t+62*.045*(1-np.exp(-t/.045))); return np.tanh(1.7*np.sin(p)*env(n, .002, .12))*.30+lp(np.random.default_rng(1).normal(size=n), 900)*env(n, .001, .008)*.12
def snare(): n = int(.26*SR); t = np.arange(n)/SR; z = np.random.default_rng(2).normal(size=n); return lp(hp(z, 700), 3600)*env(n, .002, .055)*.19+np.sin(2*np.pi*186*t)*env(n, .002, .05)*.15
def hat(d=.022): n = int(.12*SR); return lp(hp(np.random.default_rng(4).normal(size=n), 5200), 9000)*env(n, .002, d)*.14
def rim(): n = int(.1*SR); t = np.arange(n)/SR; return (np.sin(2*np.pi*820*t)+.5*np.sin(2*np.pi*1310*t))*env(n, .001, .016)*.11
#        kick                 snare                hat                  the bars that end a phrase get a lighter fill
DRUMS = [('x......x..x.....', '....x.......x...', 'o.x.o.x.o.x.o.xo', 0), ('x.....x...x..o..', '....r.......r...', 'x.o.x.o.x.oox.o.', 0), ('x.......x.x.....', '....x..o....x...', 'o.x.o.x.o.x.o.x.', 0), ('x.........x.....', '....r.......r...', 'o...o...o...o...', 0), ('x.......x...', '....r...r...', 'o.x.o.x.o.x.', 0)]
class Loop(Mix):
    def at(s, x, t, gain=1, pan=0, send=.1): s.add(np.asarray(x, 'float32'), max(0, t), gain, pan, send)
def build(job):
    name, out, kbps = job; k = TR[name]; t0 = time.time(); tune_ = k['tune']; spb = 60/k['bpm']; per = float(tune_.bar); nb = int(tune_.len/tune_.bar); rng = random.Random(name)
    # the form: sixteen bars and their return with another voice; tunes that are longer already are played once
    passes = 2 if nb <= 16 else 1; bars = nb*passes; L = bars*per*spb; ep, bass, dr, ld = (Loop(L) for _ in range(4)); swing = .16
    def sec(b): h = math.floor(b*2)/2; f = (b-h)*2; return (h+.5*(f*(1+swing) if f <= .5 else .5+.5*swing+(f-.5)*(1-swing)))*spb
    full = {k_:v for k_, v in score.CHORD.items()}; score.CHORD.update({k_:v[1:] for k_, v in full.items() if len(v) == 5}); vs = voices(tune_, 52, 71, 4); score.CHORD.update(full)      # the bass has the root, so the keys play what is above it
    half = nb//2; rest = lambda b: passes == 2 and nb*1 <= b < nb+4                # the return opens without drums
    for p in range(passes):
        for a, d, v in vs:
            a, d = float(a)+p*tune_.len.__float__(), float(d); bar = int(a//per); r, tones, root = chord(tune_.at(a % float(tune_.len)))
            if not v: continue
            # chords: laid down a little rolled, and touched again off the beat
            hits = [(0, min(d, per*.62), .62)]+([(per*.625, per*.34, .42)] if d >= per and bar%2 == 0 else [(per*.875, per*.12, .34)] if d >= per else [])
            for off, ln, vel in hits:
                for j, q in enumerate(v):
                    at = sec(a+off)+j*(.016 if off == 0 else .006)+rng.gauss(0, .005)+.008; g = vel*(1+rng.gauss(0, .07)); pan = -.35+.7*j/3
                    if k['chords'] == 'ep': ep.at(rhodes(q, ln*spb, g), at, 1, pan, .22)
                    else: ep.at(lp(tone('upright', q)[:int((ln*spb+.6)*SR)]*np.minimum(1, np.linspace(6, 0, int((ln*spb+.6)*SR)))[:len(tone('upright', q)), None] if len(tone('upright', q)) >= int((ln*spb+.6)*SR) else tone('upright', q), 1700, 1), at, g*.95, pan, .26)
            m = 33+(root-33)%12; line = [(0, min(d, per*.42), 0, .8), (per*.625, per*.2, 0, .58)]+([(per*.875, per*.11, 7 if rng.random() < .6 else 12, .5)] if bar%2 else []) if d >= per else [(0, d*.8, 0, .75)]
            for off, ln, up, vel in line:
                q = m+up; q = q-12 if q > 50 else q
                if up == 7 and (r+7)%12 not in tones: q = m
                bass.at(sub(q, ln*spb, vel), sec(a+off)+.012+rng.gauss(0, .004), 1, 0, 0)
    ks = []; K, SNR, HH, _ = DRUMS[k['drums']]; kk, ss, hh, ho, rr = kick(), snare(), hat(), hat(.09), rim(); n = len(K); lev = {'x':1, 'o':.5, 'r':1}
    for b in range(bars):
        thin = rest(b)
        for i in range(n):
            at = sec(b*per+i*per/n)
            if K[i] != '.' and not thin: g = lev[K[i]]*(1+rng.gauss(0, .05)); dr.at(kk, at, g*.95, 0, .02); ks.append((at, g))
            if SNR[i] != '.' and not thin: dr.at(rr if SNR[i] == 'r' else ss, at+.014, lev[SNR[i]]*(.9+rng.gauss(0, .04)), .08, .16)
            if HH[i] != '.': dr.at(hh, at+rng.gauss(0, .004), lev[HH[i]]*(.55 if thin else .8)*(1+rng.gauss(0, .12)), -.25, .05)
        if b%8 == 7 and not thin: dr.at(ho, sec(b*per+per*.875), .7, -.25, .08)
    # the melody: the first voice, then the second; the return leaves room before it comes in
    def say(who, m, at, d, vel, gain=1):
        if who in ('guitar', 'ukulele'): ld.at(pluck(m, d, vel, .42 if who == 'guitar' else .6, 1.5 if who == 'guitar' else .7), at, 1.35*gain, -.18, .3)
        else:
            x = tone(who, m, rng.randrange(8)); struck = who in STRUCK; ln = int((d+(.9 if struck else .12))*SR); x = x[:ln].copy(); r = min(len(x), int((.5 if struck else .14)*SR)); x[len(x)-r:] *= (np.cos(np.linspace(0, math.pi, r))*.5+.5)[:, None]
            if not struck: a = min(len(x), int(.05*SR)); x[:a] *= np.linspace(0, 1, a)[:, None]
            ld.at(lp(x, 2600 if who in ('harmon', 'glocks', 'pizzv') else 3400, 1), at, vel*.72*gain*{'glocks':.5, 'harmon':.7, 'kalimba':1.1, 'pizzv':1.0, 'flute':.8, 'clarinet':.85}.get(who, 1), .14, .34)
    for p in range(passes):
        for t, d, m in tune_.notes:
            t, d = float(t), float(d); bar = int(t//per); b = bar+p*nb; first = p == 0 if passes == 2 else bar < half
            if passes == 2 and p == 1 and bar < 4: continue     # chords alone
            who = k['lead'] if first else k['second']; lift = 12 if who in ('glocks',) else 0
            if who in ('clarinet', 'harmon') and m > 79: m -= 12
            say(who, m+lift, sec(t+p*float(tune_.len))+.02+rng.gauss(0, .009), d*spb*.95, .62*(1+rng.gauss(0, .08))*(1 if t%2 == 0 else .88))
            if passes == 2 and p == 1 and bar >= 8 and d >= 1.5: say(k['lead'], m, sec(t+p*float(tune_.len))+spb*.75, d*spb*.6, .34)     # a faint answer
    wrap = lambda m, room_=(1.5, 3000): m.out(True, room_); N = ep.n; twice = lambda f, x: f(np.concatenate([x, x]))[N:]; tt = np.arange(N)/SR
    duck = np.ones(N+SR)
    for at, g in ks: i = int(at*SR); w = min(int(.3*SR), len(duck)-i); duck[i:i+w] = np.minimum(duck[i:i+w], 1-.24*g*np.exp(-np.arange(w)/SR/.10))
    keys = twice(lambda x: lp(x, 3400, 1), wrap(ep))*duck[:N, None]; cyc = lambda f: max(1, round(f*N/SR)); lfo = .16*np.sin(2*np.pi*cyc(2.1)*np.arange(N)/N); keys *= np.stack([1+lfo, 1-lfo], 1)
    parts = {'keys':keys, 'bass':wrap(bass), 'drums':wrap(dr, (.6, 3000)), 'lead':wrap(ld, (1.9, 3200))}; want = {'keys':-21.5, 'bass':-28, 'drums':-26.5, 'lead':-21.5}; y = sum(v*10**((want[q]-lufs(v))/20) for q, v in parts.items())
    # an old tape machine: it wavers, rounds the edges and keeps the top soft
    i = np.arange(N)+19*np.sin(2*np.pi*cyc(.45)*np.arange(N)/N)+1.6*np.sin(2*np.pi*cyc(5.3)*np.arange(N)/N); j = np.floor(i).astype(int); f = (i-j)[:, None]; y = y[j % N]*(1-f)+y[(j+1) % N]*f; y = np.tanh(y*2.2)/2.2; y = twice(lambda x: lp(x, 6800, 1), y)
    g = np.random.default_rng(9); dust = np.zeros((N, 2)); at = g.integers(0, N, int(N/SR*5)); dust[at, g.integers(0, 2, len(at))] = g.exponential(1, len(at))*g.choice([-1, 1], len(at)); dust = twice(lambda x: lp(hp(x, 900), 4200), dust)*.05; hiss = twice(lambda x: lp(hp(x, 400), 3500, 1), g.normal(size=(N, 2)))*.0011
    if k['air'] in ('rain', 'sea'):                            # weather far behind the window
        z = twice(lambda x: lp(hp(x, 300 if k['air'] == 'sea' else 1200), 1500 if k['air'] == 'sea' else 5000, 1), g.normal(size=(N, 2))); z *= (.35+.65*np.sin(np.pi*cyc(.11)*np.arange(N)/N)[:, None]**2) if k['air'] == 'sea' else 1; hiss += z*(.010 if k['air'] == 'sea' else .007)
    if k['air'] == 'sleigh':
        s = Loop(L); bell = sample(SLEIGH[0])[:int(.5*SR)]; bell = bell*(.1/loud(bell)); [s.at(bell, sec(b*per+per/2), .16, -.3, .2) for b in range(bars)]; y += twice(lambda x: lp(x, 6000, 1), wrap(s))
    y = squeeze(y+dust+hiss, -20, 1.5, True); size = save(y, f'{out}/{name}.mp3', kbps, loop=True)
    X = np.abs(np.fft.rfft(y.mean(1)))**2; fr = np.fft.rfftfreq(N, 1/SR); band = lambda a, z: 10*np.log10(X[(fr >= a) & (fr < z)].sum()/X.sum()+1e-12)
    return name, {'loop':round(L, 5), 'key':tune_.key, 'bpm':k['bpm']}, f"{name:10} {L:5.1f}s {size/1e3:5.0f} kB loud {lufs(y):.1f} peak {np.abs(y).max():.2f} middle {(X*fr).sum()/X.sum():4.0f} Hz bands "+' '.join(f'{band(a, z):5.1f}' for a, z in ((20,120),(120,500),(500,2000),(2000,6000),(6000,16000)))+f' {time.time()-t0:.0f}s'
if __name__ == '__main__':
    from multiprocessing import Pool
    if sys.argv[3:] == ['proof']: [print(n, *v['tune'].lint()[:9], sep='\n   ') for n, v in TR.items() if v['tune'].lint() and n[0] == 'w']; sys.exit()
    out = sys.argv[2]; os.makedirs(out, exist_ok=True); info = json.load(open(f'{out}/tunes.json')) if os.path.exists(f'{out}/tunes.json') else {}
    with Pool(3, maxtasksperchild=2) as pool:
        for n, meta, line in pool.imap(build, [(n, out, 72) for n in sys.argv[3:] or TR]): info[n] = meta; print(line, flush=True)
    json.dump(info, open(f'{out}/tunes.json', 'w'), indent=0, sort_keys=True)
