"""Is every recorded player in tune? Plays each instrument's notes through the same code the music uses and measures the pitch that comes out.
  python proof.py SOUNDS_DIR [names]"""
import sys, orchestra
orchestra.SND = sys.argv[1]
from orchestra import *
def pitch(x, m, kind):
    x = x.mean(1); a = int(SR*(.15 if kind == 's' else .05)); y = x[a:a+int(SR*(.9 if kind == 's' else .7))]; N = 1 << 17; X = np.abs(np.fft.rfft(y*np.hanning(len(y)), N)); fr = SR/N; best = (0, 0); f0 = hz(m)
    for c in np.arange(-160, 161, 2.):
        f = f0*2**(c/1200); v = 0
        for h in ((1,) if kind == 'b' else (1,2,3,4,5,6)):
            k = f*h/fr
            if k < N/2-3: j = int(k); v += (X[max(0, j-1):j+3].max())**.6/h**.35
        if v > best[1]: best = (c, v)
    return best[0]
def job(name):
    kind = KIT[name][2]; ms = sorted({g['m'] for g in bank()[name]}); bad = []
    for m in range(ms[0], ms[-1]+1):
        c = pitch(tone(name, m), m, kind)
        if abs(c) > 22: bad.append(f'{m}:{c:+.0f}')
    return f"{name:12} {ms[-1]-ms[0]+1:3} notes, {len(bad)} off by more than 22 cents: {' '.join(bad)}"
if __name__ == '__main__':
    from multiprocessing import Pool
    with Pool(3) as p:
        for l in p.imap(job, sys.argv[2:] or list(KIT)): print(l, flush=True)
