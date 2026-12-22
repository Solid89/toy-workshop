"""The recorded orchestra. Loads public-domain recordings (VCSL and VSCO 2 Community Edition, both CC0), finds the true pitch and the first
sound of each one, evens out their loudness, and plays notes from them. Everything the game plays is mixed from these.

  python orchestra.py SOUNDS_DIR   measures every recording once and stores the result in SOUNDS_DIR/bank.json"""
import os, re, sys, json, math, functools
import numpy as np, soundfile as sf
from scipy.signal import resample_poly, fftconvolve, butter, sosfilt, sosfiltfilt
SR = 44100
SND = os.environ.get('WORKSHOP_SOUNDS', ''); NAMES = {'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def midi(name): m = re.match(r'^([A-G])([#b]?)(-?\d)$', name); return NAMES[m[1]] + {'#':1,'b':-1,'':0}[m[2]] + 12*(int(m[3])+1)
def hz(m): return 440*2**((m-69)/12)
# name: (folder pattern, file pattern, how to look for the pitch, extra octaves the file names are off by or None to find out)
KIT = {
 'marimba':('vcsl/.*/Marimba/', r'_(med)_','b'), 'marimbaf':('vcsl/.*/Marimba/', r'_(loud)_','b'), 'glock':('vcsl/.*/Glockenspiel/', r'medium','b'), 'glocks':('vcsl/.*/Glockenspiel/', r'soft','b'),
 'xylo':('vcsl/.*/Xylophone/', r'_ff_','b'), 'xylos':('vcsl/.*/Xylophone/', r'_pp_','b'), 'vibes':('vcsl/.*/Vibraphone/', r'soft','b'), 'chimes':('vcsl/.*/Hand Chimes/', r'sus','b'), 'tubular':('vcsl/.*/Tubular Bells 1/', r'_(f|ff|fff)_','b'),
 'kalimba':('vcsl/.*/Kalimba, Tanzania/', r'Main','b'), 'mbira':('vcsl/.*/Kalimba, Kenya/', r'Main','b'), 'harp':('vcsl/.*/Concert Harp/', r'_(mf|p)\d','b'), 'harpf':('vcsl/.*/Concert Harp/', r'_f\d','p'),
 'upright':('vcsl/.*/Upright Piano, Knight/', r'vl1','p'), 'uprightf':('vcsl/.*/Upright Piano, Knight/', r'vl2','p'), 'grand':('vcsl/.*/Grand Piano, Steinway B/', r'vl2','p'), 'grandf':('vcsl/.*/Grand Piano, Steinway B/', r'vl3','p'),
 'organ':('vcsl/.*/Renaissance Organ/', r'8foot','s'), 'organ4':('vcsl/.*/Renaissance Organ/', r'4foot','s'), 'organf':('vcsl/.*/Renaissance Organ/', r'Full','s'),
 'recorder':('vcsl/.*/Baroque Alto Recorder/', r'SusVib','s'), 'recorderx':('vcsl/.*/Baroque Alto Recorder/', r'Stac','s'), 'soprano':('vcsl/.*/Baroque Soprano Recorder/', r'_Sus','s'), 'sopranox':('vcsl/.*/Baroque Soprano Recorder/', r'Stac','s'),
 'ocarina':('vcsl/.*/Ocarina, Typical/', r'SusVib','s'), 'harmonica':('vcsl/.*/Harmonica-Hohner-Special20-C/', r'Vib','s'), 'strum':('vcsl/.*/Strumstick/', r'vl2','p'), 'psaltery':('vcsl/.*/Psaltery', r'Pluck','p'), 'psalterybow':('vcsl/.*/Psaltery', r'Bow','s'),
 'balafon':('vcsl/.*/Balafon/', r'vl2','b'),
 'flute':('vsco/.*/Flute/susvib', r'','s'), 'flutex':('vsco/.*/Flute/stac', r'_v2_','s'), 'piccolo':('vsco/.*/Piccolo/Sus', r'','s'), 'piccolox':('vsco/.*/Piccolo/Stac', r'','s'), 'clarinet':('vsco/.*/Clarinet/susLong', r'','s'), 'clarinetx':('vsco/.*/Clarinet/stac', r'','s'),
 'bassoon':('vsco/.*/Bassoon/vib', r'','s'), 'bassoonx':('vsco/.*/Bassoon/stac', r'_v2_','s'), 'oboe':('vsco/.*/Oboe/Vib', r'','s'), 'oboex':('vsco/.*/Oboe/Stacc', r'','s'),
 'horn':('vsco/.*/F Horn/sus', r'','s'), 'hornx':('vsco/.*/F Horn/stac', r'_v2_','s'), 'hornmute':('vsco/.*/F Horn/mute', r'','s'), 'trumpet':('vsco/.*/Trumpet/susvib', r'','s'), 'trumpetx':('vsco/.*/Trumpet/stac', r'_v2_','s'), 'trumpetmute':('vsco/.*/Trumpet/straightM', r'','s'), 'harmon':('vsco/.*/Trumpet/harmonM', r'','s'),
 'trombone':('vsco/.*/Tenor Trombone/sus', r'','s'), 'trombonex':('vsco/.*/Tenor Trombone/stac', r'','s'), 'tuba':('vsco/.*/Tuba/sus', r'','s'), 'tubax':('vsco/.*/Tuba/stac', r'','s'),
 'violins':('vsco/.*/Violin Section/susVib', r'_v1','s'), 'violinsf':('vsco/.*/Violin Section/susVib', r'_v2','s'), 'violas':('vsco/.*/Viola Section/susvib', r'_v1','s'), 'cellos':('vsco/.*/Cello Section/susvib', r'_v1','s'), 'basses':('vsco/.*/Solo Contrabass/SusVib', r'_v1','s'),
 'violinx':('vsco/.*/Violin Section/Spic', r'','s'), 'violax':('vsco/.*/Viola Section/spic', r'','s'), 'cellox':('vsco/.*/Cello Section/spic', r'','s'), 'pizzv':('vsco/.*/Violin Section/Pizz', r'','p'), 'pizza':('vsco/.*/Viola Section/pizz', r'','p'), 'pizzc':('vsco/.*/Cello Section/pizzT', r'','p'), 'pizzb':('vsco/.*/Solo Contrabass/Pizz', r'','p'),
 'tremv':('vsco/.*/Violin Section/Trem', r'','s'), 'tremc':('vsco/.*/Cello Section/trem', r'','s'), 'fiddle':('vsco/.*/Solo Violin/Arco Vib', r'','s'), 'fiddlepizz':('vsco/.*/Solo Violin/Pizz', r'','p'),
}
def read(path, mono=True):
    x, r = sf.read(path, dtype='float32', always_2d=True)
    if mono: x = x.mean(1)
    if r != SR: g = math.gcd(r, SR); x = resample_poly(x, SR//g, r//g, axis=0).astype('float32')
    return x
def onset(x, gate=.02):
    """First sample of the real sound: where the level first passes a small part of the peak."""
    w = 64; n = len(x)//w
    if not n: return 0
    e = np.abs(x[:n*w]).reshape(n, w).max(1); pk = np.abs(x).max()+1e-9; i = int(np.argmax(e > gate*pk)); return max(0, i*w-90)
def cents(x, guess, kind):
    """How far, in cents, the sound is from the note `guess`, and how strongly it repeats (or rings) at that note."""
    f0 = hz(guess); a = int(SR*(.12 if kind == 's' else .04)); y = x[a:a+int(SR*(1.2 if kind == 's' else .6))]
    if len(y) < 3000: y = x[:8000]
    if kind != 'b':                                            # strings and wind: does the wave repeat at this pitch?
        T = SR/f0; lo, hi = int(T*2**(-90/1200)), int(T*2**(90/1200))+2; y = y[:max(6000, hi*4)]; n = len(y)-hi-1
        if n < 500: return 0, 0
        u = y[:n]; e = float((u*u).sum()); r = np.array([float((u*y[l:l+n]).sum())/math.sqrt(e*float((y[l:l+n]**2).sum())+1e-12) for l in range(max(2, lo-1), hi+1)]); k = int(np.argmax(r))
        d = .5*(r[k-1]-r[k+1])/(r[k-1]-2*r[k]+r[k+1]-1e-12) if 0 < k < len(r)-1 else 0; return 1200*math.log2(T/(max(2, lo-1)+k+d)), float(r[k])
    N = 1 << 17; m = np.abs(np.fft.rfft(y*np.hanning(len(y)), N)); fr = SR/N; a, b = int(f0*2**(-90/1200)/fr), int(f0*2**(90/1200)/fr)+2
    if b >= len(m): return 0, 0
    k = a+int(np.argmax(m[a:b])); d = .5*(m[k-1]-m[k+1])/(m[k-1]-2*m[k]+m[k+1]+1e-12); return 1200*math.log2((k+d)*fr/f0), float(m[k]/(m.max()+1e-9))
def right_octave(x, note, kind):
    c = [(o, *cents(x, note+12*o, kind)) for o in (-1,0,1,2)]; top = max(q[2] for q in c)
    if kind == 'b': return max(c, key=lambda q: q[2])
    return next(q for q in reversed(c) if q[2] > .82*top)      # the shortest repeat that is nearly as good as the best
def comb(x, m, a, d, soft):
    """Cents away from note m, judged by how well the first six overtones line up."""
    i = int(a*SR); y = x[i:i+int(d*SR)]; n = len(y)
    if n < 2500: return None
    w = np.hanning(n) if soft else np.minimum(1, np.arange(n)/(.01*SR))*np.minimum(1, (n-np.arange(n))/(.03*SR)); N = 1 << 17; X = np.abs(np.fft.rfft(y*w, N))**.6; fr = SR/N; X = np.maximum(np.maximum(X, np.roll(X, 1)), np.roll(X, -1)); cs = np.arange(-120, 121, 2.); f = hz(m)*2**(cs/1200); v = sum(X[np.minimum((f*h/fr).round().astype(int), N//2)]*h**-.35 for h in range(1, 7)); return float(cs[int(np.argmax(v))])
def fine(x, m, kind):
    got = [c for c in (comb(x, m, .05, .7, True), comb(x, m, .05, .7, False), comb(x, m, .15, .5, False)) if c is not None] if kind == 'p' else [c for c in (comb(x, m, .15, .8, True), comb(x, m, .3, .9, True), comb(x, m, .05, .4, True)) if c is not None]
    return float(np.median(got)) if got else 0.0
def one(job):
    name, (folder, pat, kind), files = job; got = []
    for rel in files:
        base = os.path.basename(rel)
        if not re.search(folder, rel) or not re.search(pat, base) or re.search(r'_rel[_.]|_Rel_|Decay', base): continue
        m = re.search(r'(?:^|_| )([A-G]#?-?\d)(?=[_. ])', base)
        if not m: continue
        try: x = read(os.path.join(SND, rel))
        except Exception as e: print('UNREADABLE', rel, e); continue
        x = x[onset(x):]; note = midi(m[1]); o, ct, st = right_octave(x, note, kind); body = x[:int(SR*(1.0 if kind == 's' else .5))]
        got.append({'f':rel, 'n':note, 'o':o, 'c':round(ct, 1), 's':round(st, 2), 'r':round(float(np.sqrt((body**2).mean())), 5), 'p':round(float(np.abs(x).max()), 4), 'len':round(len(x)/SR, 2)})
    if not got: return name, [], 'NOTHING FOR '+name
    votes = [g['o'] for g in got if g['s'] > .6]; octave = max(set(votes), key=votes.count) if votes else 0; odd = [f"{g['n']}:{g['o']}({g['s']})" for g in got if g['o'] != octave]
    for g in got:
        g['m'] = g['n']+12*octave
        x = read(os.path.join(SND, g['f'])); x = x[onset(x):]
        if kind != 'b': g['c'] = fine(x, g['m'], kind)
        elif g['o'] != octave: g['c'], g['s'] = (round(v, 2) for v in cents(x, g['m'], kind))
    cs = [g['c'] for g in got]; return name, got, f"{name:12} {len(got):3} notes  {min(g['m'] for g in got)}-{max(g['m'] for g in got)}  octave {octave:+d}  cents {min(cs):+.0f}..{max(cs):+.0f}  odd {odd[:6]}"
def measure(only=()):
    from multiprocessing import Pool
    files = sorted(os.path.relpath(os.path.join(d, f), SND) for lib in ('vcsl','vsco') for d, _, fs in os.walk(os.path.join(SND, lib)) if '.git' not in d for f in fs if f.endswith('.wav'))
    out = os.path.join(SND, 'bank.json'); bank = json.load(open(out)) if only and os.path.exists(out) else {}
    with Pool(4) as pool:
        for name, got, line in pool.imap(one, [(k, v, files) for k, v in KIT.items() if not only or k in only]): print(line, flush=True); bank[name] = got
    json.dump(bank, open(out+'.new', 'w')); os.replace(out+'.new', out)
# ----- playing -----
STRUCK = {k for k, v in KIT.items() if v[2] != 's'}
@functools.lru_cache(1)
def bank(): return json.load(open(os.path.join(SND, 'bank.json')))
def kweight(x):                                                # how loud the ear finds it (BS.1770 weighting)
    b1 = np.array([1.53090959, -2.65116903, 1.16916686]); a1 = np.array([1, -1.66363794, .71255336]); b2 = np.array([1., -2., 1.]); a2 = np.array([1, -1.98916967, .98919159])
    return sosfilt(np.array([[*b1, *a1], [*b2, *a2]]), x, axis=0)
def loud(x, win=.05):
    k = kweight(x if x.ndim > 1 else x[:, None]); w = int(win*SR); n = max(1, len(k)//w); k = np.pad(k, ((0, max(0, w-len(k))), (0, 0))); return float(np.sqrt((k[:n*w]**2).reshape(n, w, -1).mean((1, 2))).max())+1e-9
def lufs(x):
    k = kweight(x); w = int(.4*SR); h = w//4; e = np.array([(k[i:i+w]**2).mean(0).sum() for i in range(0, max(1, len(k)-w), h)])+1e-12; g = e[-.691+10*np.log10(e) > -70]
    if not len(g): return -99
    r = -.691+10*np.log10(g.mean())-10; g = g[-.691+10*np.log10(g) > r]; return float(-.691+10*np.log10(g.mean()))
@functools.lru_cache(4000)
def sample(path):
    x = read(os.path.join(SND, path), mono=False); x = np.repeat(x, 2, 1) if x.shape[1] == 1 else x[:, :2]; x = x[onset(x.mean(1)):]; m = x.mean(1, keepdims=True); x = m+(x-m)*.7; f = min(60, len(x)); x[:f] *= np.linspace(0, 1, f)[:, None]; return x
def shift(x, ratio):                                           # play faster or slower without aliasing
    from fractions import Fraction
    if abs(ratio-1) < 2e-4: return x
    q = Fraction(1/ratio).limit_denominator(160); return resample_poly(x, q.numerator, q.denominator, axis=0).astype('float32')
@functools.lru_cache(6000)
def tone(name, m, turn=0, longest=6.0):
    """One recorded note of an instrument, tuned to m, at an even loudness."""
    notes = bank()[name]; near = min(abs(g['m']-m) for g in notes); pick = [g for g in notes if abs(g['m']-m) == near]; g = pick[turn%len(pick)]; r = 2**((m-g['m']-g['c']/100)/12)
    x = sample(g['f']); x = shift(x[:int((longest+.2)*r*SR)], r)[:int(longest*SR)]; return x*(.1/loud(x[:int(.8*SR)]))
@functools.lru_cache(8)
def room(seconds=1.3, bright=5200, seed=3):
    rng = np.random.default_rng(seed); n = int(seconds*1.25*SR); t = np.arange(n)/SR; ir = np.zeros((n, 2))
    for lo, hi, rt in ((60, 400, 1.05), (400, 1800, 1.0), (1800, bright, .72), (bright, 13000, .38)): ir += sosfilt(butter(2, (lo, hi), 'band', fs=SR, output='sos'), rng.normal(size=(n, 2)), axis=0)*np.exp(-6.9*t/(seconds*rt))[:, None]*(1 if hi < 6000 else .5)
    ir[:int(.012*SR)] = 0; ir *= (1-np.exp(-t/.018))[:, None]
    for d, g in ((.013, .5), (.019, .42), (.027, .36), (.036, .3), (.049, .22)): ir[int(d*SR), 0] += g*8*(.6+.4*rng.random()); ir[int((d+.0035)*SR), 1] += g*8*(.6+.4*rng.random())
    return (ir/np.sqrt((ir**2).sum(0).mean())).astype('float32')
class Mix:
    def __init__(s, seconds, tail=4.0): s.n = int(round(seconds*SR)); s.dry = np.zeros((s.n+int(tail*SR), 2), 'float32'); s.wet = np.zeros_like(s.dry); s.lead = np.zeros_like(s.dry); s.leading = False
    def add(s, x, at, gain=1, pan=0, send=.18):
        i = int(round(at*SR)); x = x if x.ndim > 1 else np.repeat(x[:, None], 2, 1)
        if i < 0: x = x[-i:]; i = 0
        x = x[:max(0, len(s.dry)-i)]; a = (pan+1)*math.pi/4; g = np.array([math.cos(a), math.sin(a)])*math.sqrt(2)*gain
        if len(x): s.dry[i:i+len(x)] += x*g; s.leading and s.lead.__setitem__(slice(i, i+len(x)), s.lead[i:i+len(x)]+x*g); s.wet[i:i+len(x)] += x*g*send
    def play(s, name, m, at, dur, vel=.7, gain=1, pan=0, send=.18, turn=0, ring=None, bend=None):
        """A note: struck and plucked ones ring on past their length, held ones stop with a short release."""
        struck = name in STRUCK; hold = dur+(ring if ring is not None else .5 if struck else .07); x = tone(name, m, turn, 6.0 if hold < 5.9 else 9.0); n = min(len(x), int(hold*SR)); y = x[:n].copy(); r = min(n, int((.35 if struck else .11)*SR)); y[n-r:] *= (np.cos(np.linspace(0, math.pi, r))*.5+.5)[:, None]
        if vel < .6: y = sosfilt(butter(1, 1800+vel*12000, fs=SR, output='sos'), y, axis=0)
        s.add(y, at, gain*vel**1.4, pan, send)
    def out(s, loop=False, room_=(1.3, 5200)):
        y = s.dry+np.stack([fftconvolve(s.wet[:, c], room(*room_)[:, c])[:len(s.wet)] for c in (0, 1)], 1)
        if loop: L = s.n; z = y[:L].copy(); t = y[L:]; z[:len(t)] += t[:L]; return z
        return y
def squeeze(x, target, ratio=2.0, loop=False, ceiling=.84):
    """Evens out loud and quiet moments a little, sets the loudness and keeps peaks under the ceiling."""
    L = len(x); y = np.concatenate([x, x, x]) if loop else x; y = sosfilt(butter(2, 34, 'high', fs=SR, output='sos'), y, axis=0); y = y*10**((target-lufs(y[L:2*L] if loop else y))/20)
    if ratio > 1:
        e = np.sqrt(np.maximum(1e-9, sosfiltfilt(butter(1, 6, fs=SR, output='sos'), (kweight(y)**2).mean(1)))); th = 10**((target+1)/20)*.75; y = y*np.minimum(1, (e/th)**(1/ratio-1))[:, None]; y *= 10**((target-lufs(y[L:2*L] if loop else y))/20)
    from scipy.ndimage import minimum_filter1d, uniform_filter1d
    g = np.minimum(1, ceiling/(np.abs(y).max(1)+1e-9)); w = int(.004*SR); g = uniform_filter1d(minimum_filter1d(g, 2*w+1), w); y = y*g[:, None]; return y[L:2*L] if loop else y
def save(x, path, kbps=96, loop=False):
    """MP3. A loop is written with a little of its end before the start and of its start after the end, so the player can loop anywhere inside."""
    import subprocess, tempfile
    if loop: a, b = int(.15*SR), int(.35*SR); x = np.concatenate([x[-a:], x, x[:b]])
    w = tempfile.mktemp('.wav'); sf.write(w, np.clip(x, -1, 1), SR, subtype='PCM_16'); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', w, '-codec:a', 'libmp3lame', '-b:a', f'{kbps}k', '-ar', str(SR), path], check=True); os.remove(w); return os.path.getsize(path)
if __name__ == '__main__': SND = sys.argv[1]; measure(sys.argv[2:])
